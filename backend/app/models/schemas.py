from pydantic import BaseModel, field_validator, ConfigDict
from typing import Optional
from datetime import date, time
from decimal import Decimal
from enum import Enum


class TurnoEnum(str, Enum):
    diurno = "diurno"
    noturno = "noturno"


class TipoDiaEnum(str, Enum):
    TRAB = "TRAB"
    DUNT = "DUNT"
    FOLG = "FOLG"
    FERIADO = "FERIADO"


# ── Auth ──────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ── Colaborador ───────────────────────────────────────────────────────────────

class ColaboradorBase(BaseModel):
    nome: str
    matricula: str
    pis: Optional[str] = None
    cpf: Optional[str] = None
    cargo: Optional[str] = None
    departamento: Optional[str] = None
    data_admissao: Optional[date] = None
    turno_padrao: TurnoEnum = TurnoEnum.diurno


class ColaboradorCreate(ColaboradorBase):
    pass


class ColaboradorOut(ColaboradorBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    ativo: bool


# ── Registro ──────────────────────────────────────────────────────────────────

class RegistroBase(BaseModel):
    data: date
    tipo_dia: TipoDiaEnum
    turno: TurnoEnum
    presenca: bool
    hora_inicio: Optional[time] = None
    hora_saida: Optional[time] = None
    hora_noturna: Optional[str] = None
    feriado: bool = False
    observacao: Optional[str] = None


class RegistroOut(RegistroBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    horas_realizadas: Optional[Decimal] = None
    horas_positivas: Optional[Decimal] = None
    he_50: Optional[Decimal] = None
    he_100: Optional[Decimal] = None


# ── Espelho ───────────────────────────────────────────────────────────────────

class EspelhoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    mes_referencia: str
    ciclo_inicio: date
    ciclo_fim: date
    processado: bool
    colaborador: ColaboradorOut
    registros: list[RegistroOut] = []


# ── Fechamento ────────────────────────────────────────────────────────────────

class FechamentoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    total_he_50: Decimal
    total_he_100: Decimal
    total_adn: Decimal
    total_trabalhado: Decimal
    dias_trabalhados: int
    dias_falta: int
    espelho: EspelhoOut


# ── Upload / Extração ─────────────────────────────────────────────────────────

class RegistroExtraido(BaseModel):
    """Schema intermediário retornado pela IA antes de salvar no banco."""
    data: str          # "DD/MM/YYYY"
    dia_semana: str    # "SEG" | "TER" ...
    tipo_dia: str      # "TRAB" | "DUNT" | "FOLG" | "FERIADO"
    presenca: bool
    inicio: Optional[str] = None   # "HH:MM"
    saida: Optional[str] = None    # "HH:MM"
    hora_noturna: Optional[str] = None
    feriado: bool = False
    observacao: Optional[str] = None


class ColaboradorExtraido(BaseModel):
    nome: str
    matricula: str
    pis: Optional[str] = None
    cpf: Optional[str] = None
    cargo: Optional[str] = None
    departamento: Optional[str] = None
    data_admissao: Optional[str] = None
    mes_referencia: str
    turno: TurnoEnum
    registros: list[RegistroExtraido]


class ExtractionResult(BaseModel):
    colaboradores: list[ColaboradorExtraido]


# ── Dashboard ─────────────────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_colaboradores: int
    total_he_50_minutos: int
    total_he_100_minutos: int
    total_adn_minutos: int
    ciclo: str


class RegistroHE(BaseModel):
    colaborador_nome: str
    colaborador_cargo: Optional[str]
    data: date
    dia_semana: str
    turno: TurnoEnum
    hora_inicio: Optional[time]
    hora_saida: Optional[time]
    minutos: int
    observacao: Optional[str] = None


class RegistroADN(BaseModel):
    data: date
    dia_semana: str
    colaborador_nome: str
    colaborador_cargo: Optional[str]
    hora_inicio: Optional[time]
    hora_saida: Optional[time]
    hora_noturna: str
    minutos: int


class DashboardResponse(BaseModel):
    stats: DashboardStats
    jornada_geral: list[dict]
    he_50: list[RegistroHE]
    he_100: list[RegistroHE]
    adicional_noturno: list[RegistroADN]


class UploadResponse(BaseModel):
    message: str
    espelhos_criados: int
    colaboradores: list[str]
    erros: list[str] = []