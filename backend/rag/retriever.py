
from backend.rag.vector_store import (
    user_vector_store,
    market_vector_store
)


def retrieve_resume_context(
    query: str,
    resume_id: str,
    k: int = 3
):
    """
    Retrieve relevant chunks from a specific candidate's resume.
    """

    results = user_vector_store.similarity_search(
        query=query,
        k=k,
        filter={"resume_id": resume_id}
    )

    return results


def retrieve_job_context(
    query: str,
    k: int = 3,
    job_id: str | None = None
):
    """
    Retrieve relevant chunks from a specific job description.
    """

    metadata_filter = (
        {"job_id": job_id}
        if job_id
        else None
    )

    results = market_vector_store.similarity_search(
        query=query,
        k=k,
        filter=metadata_filter
    )

    return results
