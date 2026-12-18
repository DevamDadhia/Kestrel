
from pathlib import Path

from backend.rag.chunking import split_document
from backend.rag.vector_store import add_job_chunks


def ingest_job_description(job_id: str, file_path: str):

    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError(f"Job description not found: {file_path}")

    text = path.read_text(encoding="utf-8")

    if not text.strip():
        raise ValueError("Job description file is empty.")

    chunks = split_document(
        text,
        metadata={
            "job_id": job_id,
            "source": "job_description"
        }
    )

    count = add_job_chunks(chunks, job_id)

    return {
        "job_id": job_id,
        "chunks_created": count,
        "status": "success"
    }
