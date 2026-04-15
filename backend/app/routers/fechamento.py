"""
Router de fechamento mensal.
GET /api/v1/fechamento/dashboard  — dados para o dashboard
GET /api/v1/fechamento/{ciclo}    — fechamento de um ciclo específico
"""

import logging
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.security import get_current_user
from app.models.database import (
    get_db, EspelhoPonto, RegistroPonto, Colaborador, FechamentoMensal
)
from app.models.schemas import DashboardResponse, DashboardStats, RegistroHE, RegistroADN
from app.services.calc_horas import calcular_he_50, calcular_he_100, calcular_adn, min_to_hhmm, JORNADA_BASE_MIN, calcular_trabalhado

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/fechamento", tags=["fechamento"])

DIAS_SEMANA = {0: "SEG", 1: "TER", 2: "QUA", 3: "QUI", 4: "SEX", 5: "SAB", 6: "DOM"}


def _time_str(t) -> str | None:
    return t.strftime("%H:%M") if t else None


@router.get("/dashboard", response_model=DashboardResponse)
async def get_dashboard(
    ciclo_inicio: date = Query(..., description="Início do ciclo (YYYY-MM-DD)"),
    ciclo_fim: date = Query(..., description="Fim do ciclo (YYYY-MM-DD)"),
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Retorna todos os dados do dashboard para um ciclo específico:
    - Cards de resumo
    - Tabela geral de jornada
    - Tabelas HE 50%, HE 100% e ADN
    """
    # Busca espelhos do ciclo com registros e colaboradores
    result = await db.execute(
        select(EspelhoPonto)
        .options(
            selectinload(EspelhoPonto.colaborador),
            selectinload(EspelhoPonto.registros),
            selectinload(EspelhoPonto.fechamento),
        )
        .where(
            EspelhoPonto.ciclo_inicio == ciclo_inicio,
            EspelhoPonto.ciclo_fim == ciclo_fim,
        )
    )
    espelhos = result.scalars().all()

    if not espelhos:
        raise HTTPException(
            status_code=404,
            detail=f"Nenhum espelho encontrado para o ciclo {ciclo_inicio} → {ciclo_fim}",
        )

    total_he_50_min = 0
    total_he_100_min = 0
    total_adn_min = 0
    jornada_geral = []
    he_50_rows = []
    he_100_rows = []
    adn_rows = []

    for espelho in espelhos:
        colab = espelho.colaborador
        for reg in sorted(espelho.registros, key=lambda r: r.data):
            inicio_str = _time_str(reg.hora_inicio)
            saida_str = _time_str(reg.hora_saida)
            turno = reg.turno.value
            dia_semana = DIAS_SEMANA.get(reg.data.weekday(), "")

            trab_min = calcular_trabalhado(inicio_str, saida_str) if reg.presenca else None
            saldo_min = (trab_min - JORNADA_BASE_MIN) if trab_min is not None else None

            he50 = int((reg.he_50 or 0) * 60)
            he100 = int((reg.he_100 or 0) * 60)
            adn = calcular_adn(reg.hora_noturna)

            total_he_50_min += he50
            total_he_100_min += he100
            total_adn_min += adn

            intervalo = "22:00–23:00" if turno == "noturno" else "12:00–13:00"

            # Jornada geral
            jornada_geral.append({
                "colaborador_id": colab.id,
                "colaborador_nome": colab.nome,
                "colaborador_cargo": colab.cargo,
                "data": reg.data.isoformat(),
                "dia_semana": dia_semana,
                "turno": turno,
                "tipo_dia": reg.tipo_dia.value,
                "presenca": reg.presenca,
                "hora_inicio": inicio_str,
                "intervalo": intervalo if reg.presenca else None,
                "hora_saida": saida_str,
                "trabalhado_hhmm": min_to_hhmm(trab_min) if trab_min is not None else None,
                "saldo_hhmm": min_to_hhmm(saldo_min) if saldo_min is not None else None,
                "saldo_min": saldo_min,
                "hora_noturna": reg.hora_noturna,
                "feriado": reg.feriado,
                "observacao": reg.observacao,
                "he_50_hhmm": min_to_hhmm(he50) if he50 > 0 else None,
                "he_100_hhmm": min_to_hhmm(he100) if he100 > 0 else None,
            })

            # HE 50%
            if he50 > 0:
                he_50_rows.append(RegistroHE(
                    colaborador_nome=colab.nome,
                    colaborador_cargo=colab.cargo,
                    data=reg.data,
                    dia_semana=dia_semana,
                    turno=reg.turno,
                    hora_inicio=reg.hora_inicio,
                    hora_saida=reg.hora_saida,
                    minutos=he50,
                    observacao=f"Total trabalhado: {min_to_hhmm(trab_min)}" if trab_min else None,
                ))

            # HE 100%
            if he100 > 0:
                he_100_rows.append(RegistroHE(
                    colaborador_nome=colab.nome,
                    colaborador_cargo=colab.cargo,
                    data=reg.data,
                    dia_semana=dia_semana,
                    turno=reg.turno,
                    hora_inicio=reg.hora_inicio,
                    hora_saida=reg.hora_saida,
                    minutos=he100,
                    observacao="FERIADO" if reg.feriado else "Domingo noturno após 00:00",
                ))

            # ADN
            if reg.hora_noturna and adn > 0:
                adn_rows.append(RegistroADN(
                    data=reg.data,
                    dia_semana=dia_semana,
                    colaborador_nome=colab.nome,
                    colaborador_cargo=colab.cargo,
                    hora_inicio=reg.hora_inicio,
                    hora_saida=reg.hora_saida,
                    hora_noturna=reg.hora_noturna,
                    minutos=adn,
                ))

    stats = DashboardStats(
        total_colaboradores=len(espelhos),
        total_he_50_minutos=total_he_50_min,
        total_he_100_minutos=total_he_100_min,
        total_adn_minutos=total_adn_min,
        ciclo=f"{ciclo_inicio.strftime('%d/%m/%Y')} → {ciclo_fim.strftime('%d/%m/%Y')}",
    )

    return DashboardResponse(
        stats=stats,
        jornada_geral=jornada_geral,
        he_50=he_50_rows,
        he_100=he_100_rows,
        adicional_noturno=adn_rows,
    )


@router.get("/ciclos")
async def listar_ciclos(
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Lista todos os ciclos disponíveis no banco."""
    result = await db.execute(
        select(
            EspelhoPonto.ciclo_inicio,
            EspelhoPonto.ciclo_fim,
            EspelhoPonto.mes_referencia,
        ).distinct().order_by(EspelhoPonto.ciclo_inicio.desc())
    )
    ciclos = result.all()
    return [
        {
            "ciclo_inicio": c.ciclo_inicio.isoformat(),
            "ciclo_fim": c.ciclo_fim.isoformat(),
            "mes_referencia": c.mes_referencia,
            "label": f"{c.ciclo_inicio.strftime('%d/%m/%Y')} → {c.ciclo_fim.strftime('%d/%m/%Y')}",
        }
        for c in ciclos
    ]


@router.get("/colaboradores")
async def listar_colaboradores_ciclo(
    ciclo_inicio: date = Query(...),
    ciclo_fim: date = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Lista colaboradores e seus totais para um ciclo."""
    result = await db.execute(
        select(EspelhoPonto)
        .options(
            selectinload(EspelhoPonto.colaborador),
            selectinload(EspelhoPonto.fechamento),
        )
        .where(
            EspelhoPonto.ciclo_inicio == ciclo_inicio,
            EspelhoPonto.ciclo_fim == ciclo_fim,
        )
    )
    espelhos = result.scalars().all()

    return [
        {
            "colaborador_id": e.colaborador.id,
            "nome": e.colaborador.nome,
            "matricula": e.colaborador.matricula,
            "cargo": e.colaborador.cargo,
            "turno": e.colaborador.turno_padrao.value,
            "total_he_50": str(e.fechamento.total_he_50) if e.fechamento else "0",
            "total_he_100": str(e.fechamento.total_he_100) if e.fechamento else "0",
            "total_adn": str(e.fechamento.total_adn) if e.fechamento else "0",
            "dias_trabalhados": e.fechamento.dias_trabalhados if e.fechamento else 0,
        }
        for e in espelhos
    ]