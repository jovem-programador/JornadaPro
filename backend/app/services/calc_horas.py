"""
Motor de cálculo de horas extras e adicional noturno.

Regras:
  Jornada base: 08:48 (528 minutos)
  Intervalo: 1h deduzido (diurno 12-13h / noturno 22-23h)

  HE 50%:
    - Dias úteis (seg-sex): saldo acima de 08:48
    - Sábado diurno: jornada completa trabalhada
    - Sábado noturno: tempo trabalhado ATÉ 00:00

  HE 100%:
    - Feriados: jornada completa
    - Domingo noturno (jornada SAB→DOM): horas APÓS 00:00

  ADN 20%:
    - Horas noturnas conforme coluna "Hora Noturna" do espelho
"""

from datetime import date, time
from typing import Optional

JORNADA_BASE_MIN = 8 * 60 + 48  # 528 minutos


def _hhmm_to_min(hhmm: Optional[str]) -> Optional[int]:
    """Converte "HH:MM" para minutos totais. Retorna None se inválido."""
    if not hhmm:
        return None
    try:
        h, m = hhmm.split(":")
        return int(h) * 60 + int(m)
    except (ValueError, AttributeError):
        return None


def _time_to_min(t: Optional[time]) -> Optional[int]:
    """Converte objeto time para minutos."""
    if t is None:
        return None
    return t.hour * 60 + t.minute


def min_to_hhmm(minutos: int) -> str:
    """Converte minutos para string 'HH:MM'."""
    sign = "-" if minutos < 0 else ""
    abs_min = abs(minutos)
    h = abs_min // 60
    m = abs_min % 60
    return f"{sign}{h:02d}:{m:02d}"


def calcular_trabalhado(
    inicio: Optional[str],
    saida: Optional[str],
) -> Optional[int]:
    """
    Calcula total de minutos trabalhados (já subtraindo 1h de intervalo).
    Suporta viradas de meia-noite (noturno).
    """
    i = _hhmm_to_min(inicio)
    s = _hhmm_to_min(saida)
    if i is None or s is None:
        return None

    diff = s - i
    if diff <= 0:
        diff += 24 * 60  # virada de dia

    return diff - 60  # menos 1h de intervalo


def calcular_he_50(
    inicio: Optional[str],
    saida: Optional[str],
    turno: str,
    data: date,
    feriado: bool = False,
    presenca: bool = True,
) -> int:
    """Retorna minutos de HE 50%."""
    if not presenca or not inicio or not saida:
        return 0

    trab = calcular_trabalhado(inicio, saida)
    if trab is None:
        return 0

    dow = data.weekday()  # 0=seg, 5=sab, 6=dom
    is_sabado = dow == 5
    is_domingo = dow == 6

    # Domingo vai 100%, feriado vai 100%
    if is_domingo or feriado:
        return 0

    # Sábado noturno: contabiliza apenas o tempo trabalhado até 00:00 (jornada completa = HE)
    if is_sabado and turno == "noturno":
        inicio_min = _hhmm_to_min(inicio)
        if inicio_min is not None:
            ate_meia_noite = (24 * 60 - inicio_min) - 60  # menos intervalo
            return max(0, ate_meia_noite)

    # Sábado diurno: jornada completa trabalhada como HE
    if is_sabado and turno == "diurno":
        return max(0, trab)

    # Dias úteis: saldo acima de 08:48
    saldo = trab - JORNADA_BASE_MIN
    return max(0, saldo)


def calcular_he_100(
    inicio: Optional[str],
    saida: Optional[str],
    turno: str,
    data: date,
    feriado: bool = False,
    presenca: bool = True,
) -> int:
    """Retorna minutos de HE 100%."""
    if not presenca or not inicio or not saida:
        return 0

    trab = calcular_trabalhado(inicio, saida)
    if trab is None:
        return 0

    dow = data.weekday()
    is_domingo = dow == 6

    # Feriado: jornada completa
    if feriado:
        return max(0, trab)

    # Domingo noturno (jornada sáb→dom): horas após 00:00
    if is_domingo and turno == "noturno":
        saida_min = _hhmm_to_min(saida)
        if saida_min is not None:
            return max(0, saida_min)

    return 0


def calcular_adn(hora_noturna: Optional[str]) -> int:
    """Retorna minutos de ADN a partir da string 'HH:MM'."""
    minutos = _hhmm_to_min(hora_noturna)
    return minutos if minutos is not None else 0


def calcular_saldo(
    inicio: Optional[str],
    saida: Optional[str],
    presenca: bool = True,
) -> Optional[int]:
    """Saldo em relação à jornada base (pode ser negativo)."""
    if not presenca or not inicio or not saida:
        return None
    trab = calcular_trabalhado(inicio, saida)
    if trab is None:
        return None
    return trab - JORNADA_BASE_MIN


# ── Cálculo em lote para um espelho completo ─────────────────────────────────

def calcular_totais_espelho(registros: list[dict]) -> dict:
    """
    Recebe lista de dicts com campos: data, inicio, saida, turno, feriado, presenca, hora_noturna.
    Retorna totais consolidados.
    """
    total_he_50 = 0
    total_he_100 = 0
    total_adn = 0
    total_trabalhado = 0
    dias_trabalhados = 0
    dias_falta = 0

    for r in registros:
        presenca = r.get("presenca", False)
        inicio = r.get("inicio") or r.get("hora_inicio")
        saida = r.get("saida") or r.get("hora_saida")
        turno = r.get("turno", "diurno")
        feriado = r.get("feriado", False)
        hora_noturna = r.get("hora_noturna")

        # Converte objetos time para string se necessário
        if hasattr(inicio, "strftime"):
            inicio = inicio.strftime("%H:%M")
        if hasattr(saida, "strftime"):
            saida = saida.strftime("%H:%M")

        data = r.get("data")
        if isinstance(data, str):
            from app.services.ciclo_filter import _parse_data
            data = _parse_data(data)

        if data is None:
            continue

        if presenca and inicio and saida:
            trab = calcular_trabalhado(inicio, saida)
            if trab:
                total_trabalhado += trab
                dias_trabalhados += 1
        elif not presenca and r.get("tipo_dia") == "TRAB":
            dias_falta += 1

        total_he_50 += calcular_he_50(inicio, saida, turno, data, feriado, presenca)
        total_he_100 += calcular_he_100(inicio, saida, turno, data, feriado, presenca)
        total_adn += calcular_adn(hora_noturna)

    return {
        "total_he_50": total_he_50,
        "total_he_100": total_he_100,
        "total_adn": total_adn,
        "total_trabalhado": total_trabalhado,
        "dias_trabalhados": dias_trabalhados,
        "dias_falta": dias_falta,
    }