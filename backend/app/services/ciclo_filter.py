"""
Filtro de ciclo: seleciona apenas os registros do intervalo dia 11 (mês anterior)
até dia 10 (mês atual), conforme regra de fechamento da Topografia Salobo.
"""

from datetime import date
from typing import Optional

from app.models.schemas import ColaboradorExtraido, RegistroExtraido


def _parse_data(data_str: str) -> Optional[date]:
    """Converte 'DD/MM/YYYY' para objeto date."""
    try:
        d, m, y = data_str.split("/")
        return date(int(y), int(m), int(d))
    except Exception:
        return None


def calcular_ciclo(mes_referencia: str) -> tuple[date, date]:
    """
    Calcula o intervalo do ciclo de fechamento baseado no mês de referência.

    Ex: "Abril - 2026" → ciclo_inicio=11/03/2026, ciclo_fim=10/04/2026

    Returns:
        (ciclo_inicio, ciclo_fim)
    """
    meses_pt = {
        "janeiro": 1, "fevereiro": 2, "março": 3, "abril": 4,
        "maio": 5, "junho": 6, "julho": 7, "agosto": 8,
        "setembro": 9, "outubro": 10, "novembro": 11, "dezembro": 12,
    }

    partes = mes_referencia.lower().replace(" ", "").split("-")
    nome_mes = partes[0].strip()
    ano = int(partes[1].strip())

    mes_atual = meses_pt.get(nome_mes)
    if not mes_atual:
        raise ValueError(f"Mês inválido: '{mes_referencia}'")

    # Mês anterior
    if mes_atual == 1:
        mes_anterior = 12
        ano_anterior = ano - 1
    else:
        mes_anterior = mes_atual - 1
        ano_anterior = ano

    ciclo_inicio = date(ano_anterior, mes_anterior, 11)
    ciclo_fim = date(ano, mes_atual, 10)

    return ciclo_inicio, ciclo_fim


def filtrar_registros_por_ciclo(
    colaborador: ColaboradorExtraido,
) -> tuple[list[RegistroExtraido], date, date]:
    """
    Filtra e ordena os registros de um colaborador dentro do ciclo 11→10.

    Returns:
        (registros_filtrados, ciclo_inicio, ciclo_fim)
    """
    ciclo_inicio, ciclo_fim = calcular_ciclo(colaborador.mes_referencia)

    registros_validos = []
    for registro in colaborador.registros:
        data_registro = _parse_data(registro.data)
        if data_registro is None:
            continue
        if ciclo_inicio <= data_registro <= ciclo_fim:
            registros_validos.append(registro)

    # Ordena da mais antiga para a mais recente
    registros_validos.sort(key=lambda r: _parse_data(r.data) or date.min)

    return registros_validos, ciclo_inicio, ciclo_fim