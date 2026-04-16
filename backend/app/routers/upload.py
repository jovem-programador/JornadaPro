"""
Router de upload de PDFs.
POST /api/v1/upload/pdf — recebe um ou mais arquivos, extrai e persiste.
"""

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from app.core.config import get_settings
from app.core.security import get_current_user
from app.models.database import get_db, Colaborador, EspelhoPonto, RegistroPonto, FechamentoMensal
from app.models.schemas import UploadResponse, TurnoEnum, TipoDiaEnum
from app.services.pdf_extractor import extrair_espelho_pdf
from app.services.ciclo_filter import filtrar_registros_por_ciclo, calcular_ciclo
from app.services.calc_horas import (
    calcular_he_50, calcular_he_100, calcular_adn,
    calcular_trabalhado, calcular_saldo, calcular_totais_espelho
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/upload", tags=["upload"])
settings = get_settings()

MAX_SIZE = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024


async def _get_or_create_colaborador(
    db: AsyncSession, dados: dict
) -> Colaborador:
    """Busca colaborador pela matrícula ou cria se não existir."""
    result = await db.execute(
        select(Colaborador).where(Colaborador.matricula == dados["matricula"])
    )
    colab = result.scalar_one_or_none()

    if not colab:
        colab = Colaborador(
            nome=dados["nome"],
            matricula=dados["matricula"],
            pis=dados.get("pis"),
            cpf=dados.get("cpf"),
            cargo=dados.get("cargo"),
            departamento=dados.get("departamento"),
            turno_padrao=TurnoEnum(dados.get("turno", "diurno")),
        )
        db.add(colab)
        await db.flush()
    else:
        # Atualiza dados básicos se mudaram
        colab.nome = dados["nome"]
        colab.cargo = dados.get("cargo", colab.cargo)
        colab.departamento = dados.get("departamento", colab.departamento)

    return colab


@router.post("/pdf", response_model=UploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_pdf(
    arquivos: Annotated[list[UploadFile], File(description="Um ou mais espelhos de ponto em PDF")],
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Recebe PDFs de espelho de ponto, extrai dados via IA e persiste no banco.
    Suporta upload em lote (múltiplos arquivos por vez).
    """
    if not arquivos:
        raise HTTPException(status_code=400, detail="Nenhum arquivo enviado.")

    espelhos_criados = 0
    colaboradores_processados = []
    erros = []

    for arquivo in arquivos:
        if not arquivo.filename.lower().endswith(".pdf"):
            erros.append(f"{arquivo.filename}: apenas arquivos PDF são aceitos.")
            continue

        conteudo = await arquivo.read()

        if len(conteudo) > MAX_SIZE:
            erros.append(f"{arquivo.filename}: arquivo excede {settings.MAX_UPLOAD_SIZE_MB}MB.")
            continue

        try:
            resultado = await extrair_espelho_pdf(conteudo, arquivo.filename)
        except ValueError as e:
            erros.append(f"{arquivo.filename}: {e}")
            continue

        for colab_extraido in resultado.colaboradores:
            try:
                registros_filtrados, ciclo_inicio, ciclo_fim = filtrar_registros_por_ciclo(
                    colab_extraido
                )

                # Upsert colaborador
                colab_db = await _get_or_create_colaborador(
                    db,
                    {
                        "nome": colab_extraido.nome,
                        "matricula": colab_extraido.matricula,
                        "pis": colab_extraido.pis,
                        "cpf": colab_extraido.cpf,
                        "cargo": colab_extraido.cargo,
                        "departamento": colab_extraido.departamento,
                        "turno": colab_extraido.turno.value,
                    },
                )

                # Verifica se já existe espelho para este ciclo
                espelho_existente = await db.execute(
                    select(EspelhoPonto).where(
                        EspelhoPonto.colaborador_id == colab_db.id,
                        EspelhoPonto.ciclo_inicio == ciclo_inicio,
                        EspelhoPonto.ciclo_fim == ciclo_fim,
                    )
                )
                if espelho_existente.scalar_one_or_none():
                    erros.append(
                        f"{colab_extraido.nome}: espelho para {colab_extraido.mes_referencia} já existe."
                    )
                    continue

                # Cria espelho
                espelho = EspelhoPonto(
                    colaborador_id=colab_db.id,
                    mes_referencia=colab_extraido.mes_referencia,
                    ciclo_inicio=ciclo_inicio,
                    ciclo_fim=ciclo_fim,
                    arquivo_nome=arquivo.filename,
                    processado=True,
                )
                db.add(espelho)
                await db.flush()

                # Cria registros
                registros_dict = []
                for reg in registros_filtrados:
                    from app.services.ciclo_filter import _parse_data
                    data_obj = _parse_data(reg.data)
                    if not data_obj:
                        continue

                    inicio_str = reg.inicio
                    saida_str = reg.saida

                    # Converte strings HH:MM para objetos time
                    def to_time(s):
                        if not s:
                            return None
                        try:
                            h, m = s.split(":")
                            return datetime.strptime(f"{h}:{m}", "%H:%M").time()
                        except Exception:
                            return None

                    he50 = calcular_he_50(
                        inicio_str, saida_str, colab_extraido.turno.value,
                        data_obj, reg.feriado, reg.presenca
                    )
                    he100 = calcular_he_100(
                        inicio_str, saida_str, colab_extraido.turno.value,
                        data_obj, reg.feriado, reg.presenca
                    )
                    trab = calcular_trabalhado(inicio_str, saida_str) if reg.presenca else None
                    saldo = calcular_saldo(inicio_str, saida_str, reg.presenca)

                    registro_db = RegistroPonto(
                        espelho_id=espelho.id,
                        data=data_obj,
                        tipo_dia=TipoDiaEnum(reg.tipo_dia) if reg.tipo_dia in TipoDiaEnum._value2member_map_ else TipoDiaEnum.TRAB,
                        turno=colab_extraido.turno,
                        presenca=reg.presenca,
                        hora_inicio=to_time(inicio_str),
                        hora_saida=to_time(saida_str),
                        horas_realizadas=round(trab / 60, 2) if trab else None,
                        horas_positivas=round(saldo / 60, 2) if saldo is not None else None,
                        hora_noturna=reg.hora_noturna,
                        feriado=reg.feriado,
                        observacao=reg.observacao,
                        he_50=round(he50 / 60, 2),
                        he_100=round(he100 / 60, 2),
                    )
                    db.add(registro_db)
                    registros_dict.append({
                        "data": reg.data,
                        "inicio": inicio_str,
                        "saida": saida_str,
                        "turno": colab_extraido.turno.value,
                        "feriado": reg.feriado,
                        "presenca": reg.presenca,
                        "hora_noturna": reg.hora_noturna,
                        "tipo_dia": reg.tipo_dia,
                    })

                # Cria fechamento
                totais = calcular_totais_espelho(registros_dict)
                fechamento = FechamentoMensal(
                    espelho_id=espelho.id,
                    total_he_50=round(totais["total_he_50"] / 60, 2),
                    total_he_100=round(totais["total_he_100"] / 60, 2),
                    total_adn=round(totais["total_adn"] / 60, 2),
                    total_trabalhado=round(totais["total_trabalhado"] / 60, 2),
                    dias_trabalhados=totais["dias_trabalhados"],
                    dias_falta=totais["dias_falta"],
                )
                db.add(fechamento)

                await db.commit()
                espelhos_criados += 1
                colaboradores_processados.append(colab_extraido.nome)
                logger.info(f"Espelho criado: {colab_extraido.nome} — {colab_extraido.mes_referencia}")

            except Exception as e:
                await db.rollback()
                logger.exception(f"Erro ao processar {colab_extraido.nome}: {e}")
                erros.append(f"{colab_extraido.nome}: erro interno — {e}")

    return UploadResponse(
        message=f"{espelhos_criados} espelho(s) processado(s) com sucesso.",
        espelhos_criados=espelhos_criados,
        colaboradores=colaboradores_processados,
        erros=erros,
    )