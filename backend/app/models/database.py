from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from sqlalchemy import (
    String, Integer, Boolean, Date, Time, Text,
    ForeignKey, DateTime, Numeric, Enum as SAEnum
)
from sqlalchemy.sql import func
from datetime import date, time, datetime
from decimal import Decimal
from typing import Optional
import enum

from app.core.config import get_settings

settings = get_settings()

engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.ENVIRONMENT == "development",
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
)

AsyncSessionLocal = async_sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


# ── Enums ────────────────────────────────────────────────────────────────────

class TurnoEnum(str, enum.Enum):
    diurno = "diurno"
    noturno = "noturno"


class TipoDiaEnum(str, enum.Enum):
    TRAB = "TRAB"
    DUNT = "DUNT"
    FOLG = "FOLG"
    FERIADO = "FERIADO"


# ── Models ───────────────────────────────────────────────────────────────────

class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    nome: Mapped[str] = mapped_column(String(255), nullable=False)
    ativo: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class Colaborador(Base):
    __tablename__ = "colaboradores"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    nome: Mapped[str] = mapped_column(String(255), nullable=False)
    matricula: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    pis: Mapped[Optional[str]] = mapped_column(String(20))
    cpf: Mapped[Optional[str]] = mapped_column(String(20))
    cargo: Mapped[Optional[str]] = mapped_column(String(255))
    departamento: Mapped[Optional[str]] = mapped_column(String(255))
    data_admissao: Mapped[Optional[date]] = mapped_column(Date)
    turno_padrao: Mapped[TurnoEnum] = mapped_column(
        SAEnum(TurnoEnum), default=TurnoEnum.diurno
    )
    ativo: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    espelhos: Mapped[list["EspelhoPonto"]] = relationship(back_populates="colaborador")


class EspelhoPonto(Base):
    __tablename__ = "espelhos_ponto"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    colaborador_id: Mapped[int] = mapped_column(ForeignKey("colaboradores.id"), nullable=False)
    mes_referencia: Mapped[str] = mapped_column(String(50), nullable=False)  # "Abril - 2026"
    ciclo_inicio: Mapped[date] = mapped_column(Date, nullable=False)   # 11/03/2026
    ciclo_fim: Mapped[date] = mapped_column(Date, nullable=False)       # 10/04/2026
    arquivo_nome: Mapped[Optional[str]] = mapped_column(String(500))
    processado: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    colaborador: Mapped["Colaborador"] = relationship(back_populates="espelhos")
    registros: Mapped[list["RegistroPonto"]] = relationship(back_populates="espelho")
    fechamento: Mapped[Optional["FechamentoMensal"]] = relationship(back_populates="espelho", uselist=False)


class RegistroPonto(Base):
    __tablename__ = "registros_ponto"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    espelho_id: Mapped[int] = mapped_column(ForeignKey("espelhos_ponto.id"), nullable=False)
    data: Mapped[date] = mapped_column(Date, nullable=False)
    tipo_dia: Mapped[TipoDiaEnum] = mapped_column(SAEnum(TipoDiaEnum), nullable=False)
    turno: Mapped[TurnoEnum] = mapped_column(SAEnum(TurnoEnum), nullable=False)
    presenca: Mapped[bool] = mapped_column(Boolean, default=False)
    hora_inicio: Mapped[Optional[time]] = mapped_column(Time)
    hora_saida: Mapped[Optional[time]] = mapped_column(Time)
    horas_realizadas: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))
    horas_positivas: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))
    hora_noturna: Mapped[Optional[str]] = mapped_column(String(10))  # "05:45"
    feriado: Mapped[bool] = mapped_column(Boolean, default=False)
    observacao: Mapped[Optional[str]] = mapped_column(Text)
    # Calculados pelo sistema
    he_50: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))
    he_100: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))

    espelho: Mapped["EspelhoPonto"] = relationship(back_populates="registros")


class FechamentoMensal(Base):
    __tablename__ = "fechamentos_mensais"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    espelho_id: Mapped[int] = mapped_column(ForeignKey("espelhos_ponto.id"), unique=True, nullable=False)
    total_he_50: Mapped[Decimal] = mapped_column(Numeric(6, 2), default=0)
    total_he_100: Mapped[Decimal] = mapped_column(Numeric(6, 2), default=0)
    total_adn: Mapped[Decimal] = mapped_column(Numeric(6, 2), default=0)
    total_trabalhado: Mapped[Decimal] = mapped_column(Numeric(6, 2), default=0)
    dias_trabalhados: Mapped[int] = mapped_column(Integer, default=0)
    dias_falta: Mapped[int] = mapped_column(Integer, default=0)
    observacoes: Mapped[Optional[str]] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    espelho: Mapped["EspelhoPonto"] = relationship(back_populates="fechamento")