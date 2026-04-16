"""
Extração de espelhos de ponto via pdfplumber + Claude API.
Fluxo: PDF → texto bruto → Claude (estruturação JSON) → ColaboradorExtraido
"""

import io
import json
import logging
import re
from pathlib import Path

import pdfplumber
import anthropic

from app.core.config import get_settings
from app.models.schemas import ColaboradorExtraido, ExtractionResult, TurnoEnum

logger = logging.getLogger(__name__)
settings = get_settings()

PROMPT_EXTRACAO = """Você é especialista em folhas de ponto brasileiras da empresa PROJETA CS.
Extraia todos os dados do espelho de ponto abaixo e retorne APENAS um JSON válido — sem texto extra, sem markdown, sem backticks.

Estrutura obrigatória:
{
  "colaboradores": [
    {
      "nome": "NOME COMPLETO",
      "matricula": "000000",
      "pis": "00000000000",
      "cpf": "000.000.000-00",
      "cargo": "CARGO",
      "departamento": "DEPARTAMENTO",
      "data_admissao": "DD/MM/YYYY",
      "mes_referencia": "Mês - AAAA",
      "turno": "diurno" ou "noturno",
      "registros": [
        {
          "data": "DD/MM/YYYY",
          "dia_semana": "SEG|TER|QUA|QUI|SEX|SAB|DOM",
          "tipo_dia": "TRAB|DUNT|FOLG|FERIADO",
          "presenca": true ou false,
          "inicio": "HH:MM" ou null,
          "saida": "HH:MM" ou null,
          "hora_noturna": "HH:MM" ou null,
          "feriado": true ou false,
          "observacao": "texto livre ou null"
        }
      ]
    }
  ]
}

Regras de extração:
1. turno = "noturno" se jornada esperada começa >= 17:00, caso contrário "diurno"
2. presenca = true se houver marcação na coluna "Jornada Realizada"
3. inicio e saida: extraia da coluna "Jornada Realizada" (ex: "08:00-17:48" → inicio="08:00", saida="17:48")
4. Para jornadas que viram a meia-noite (ex: "18:00-04:00"), saida="04:00" (hora do dia seguinte)
5. hora_noturna: extraia da coluna "Hora Noturna" se presente (ex: "05:45")
6. feriado = true se "Tipo Dia" for "FERIADO" ou coluna Eventos mencionar feriado
7. tipo_dia: mapeie conforme coluna "Tipo Dia" do PDF
8. observacao: capture o conteúdo da coluna "Eventos" (ex: "Atestado Médico", "FOLGA COMPENSADA")
9. Inclua TODOS os dias do período do espelho, mesmo sem marcação
10. Ordene os registros da data mais antiga para a mais recente

Espelho de ponto:
"""


def _detectar_turno(texto: str) -> TurnoEnum:
    """Heurística auxiliar para detectar turno pelo texto bruto."""
    match = re.search(r"Jornada Esperada.*?(\d{2}:\d{2})", texto)
    if match:
        hora = int(match.group(1).split(":")[0])
        return TurnoEnum.noturno if hora >= 17 else TurnoEnum.diurno
    return TurnoEnum.diurno


def _extrair_texto_pdf(file_bytes: bytes) -> str:
    """Extrai texto bruto de todas as páginas do PDF."""
    texto_paginas = []
    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        for pagina in pdf.pages:
            # Tenta extrair tabelas primeiro (mais preciso para espelhos de ponto)
            tabelas = pagina.extract_tables()
            if tabelas:
                for tabela in tabelas:
                    for linha in tabela:
                        linha_limpa = [str(c).strip() if c else "" for c in linha]
                        texto_paginas.append(" | ".join(linha_limpa))
            else:
                texto = pagina.extract_text(x_tolerance=3, y_tolerance=3)
                if texto:
                    texto_paginas.append(texto)

    return "\n".join(texto_paginas)


async def extrair_espelho_pdf(file_bytes: bytes, nome_arquivo: str = "") -> ExtractionResult:
    """
    Pipeline completo de extração:
    1. pdfplumber → texto estruturado
    2. Claude API → JSON normalizado
    3. Validação Pydantic
    """
    logger.info(f"Iniciando extração: {nome_arquivo} ({len(file_bytes)} bytes)")

    # 1. Extração de texto
    try:
        texto_bruto = _extrair_texto_pdf(file_bytes)
        logger.debug(f"Texto extraído: {len(texto_bruto)} caracteres")
    except Exception as e:
        logger.error(f"Erro ao extrair texto do PDF: {e}")
        raise ValueError(f"Não foi possível ler o PDF: {e}")

    if not texto_bruto.strip():
        raise ValueError("PDF sem conteúdo legível. Verifique se o arquivo não está protegido.")

    # 2. Chamada à Claude API
    client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)

    try:
        mensagem = await client.messages.create(
            model="claude-opus-4-5",
            max_tokens=8192,
            messages=[
                {
                    "role": "user",
                    "content": PROMPT_EXTRACAO + texto_bruto[:12000],
                }
            ],
        )
        resposta_texto = mensagem.content[0].text
        logger.debug(f"Resposta Claude: {resposta_texto[:300]}...")
    except anthropic.APIError as e:
        logger.error(f"Erro na API da Anthropic: {e}")
        raise ValueError(f"Erro ao processar com IA: {e}")

    # 3. Parse e validação
    try:
        # Remove eventuais backticks residuais
        resposta_limpa = re.sub(r"```(?:json)?", "", resposta_texto).strip()
        dados_json = json.loads(resposta_limpa)
        resultado = ExtractionResult.model_validate(dados_json)
        logger.info(f"Extração concluída: {len(resultado.colaboradores)} colaborador(es)")
        return resultado
    except (json.JSONDecodeError, Exception) as e:
        logger.error(f"Erro ao parsear resposta da IA: {e}\nResposta: {resposta_texto[:500]}")
        raise ValueError(f"Resposta da IA inválida: {e}")