import pdfplumber, anthropic

async def extrair_espelho(file_bytes: bytes) -> dict:
    # 1. extrai texto bruto com pdfplumber
    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        texto = "\n".join(p.extract_text() for p in pdf.pages)

    # 2. envia para Claude com o prompt estruturado
    client = anthropic.Anthropic()
    msg = client.messages.create(
        model="claude-opus-4-5",
        max_tokens=4096,
        messages=[{"role": "user", "content": PROMPT_EXTRACAO + texto}]
    )

    # 3. parseia o JSON retornado
    return json.loads(msg.content[0].text)