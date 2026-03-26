import io
import os

import docx
import pdfplumber


def extract_text_from_pdf(file_storage) -> str:
    """Extract text from a PDF file uploaded through Flask."""
    file_bytes = io.BytesIO(file_storage.read())
    text_parts = []

    with pdfplumber.open(file_bytes) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text() or ""
            text_parts.append(page_text)

    file_storage.stream.seek(0)
    return "\n".join(text_parts).strip()


def extract_text_from_docx(file_storage) -> str:
    """Extract text from a DOCX document."""
    document = docx.Document(io.BytesIO(file_storage.read()))
    text_parts = [paragraph.text for paragraph in document.paragraphs]
    file_storage.stream.seek(0)
    return "\n".join(text_parts).strip()


def extract_text_from_txt(file_storage) -> str:
    """Extract text from a plain text file."""
    text = file_storage.read().decode("utf-8", errors="ignore")
    file_storage.stream.seek(0)
    return text.strip()


def extract_text_from_file(file_storage) -> str:
    """Route the uploaded file to the correct parser based on extension."""
    extension = os.path.splitext(file_storage.filename)[1].lower()

    if extension == ".pdf":
        return extract_text_from_pdf(file_storage)
    if extension == ".docx":
        return extract_text_from_docx(file_storage)
    if extension == ".txt":
        return extract_text_from_txt(file_storage)

    raise ValueError("Unsupported file format.")
