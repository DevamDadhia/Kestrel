
from langchain_chroma import Chroma

from backend.rag.embeddings import get_embedding_model
from backend.config import CHROMA_PERSIST_DIRECTORY


embedding_model = get_embedding_model()

user_vector_store = Chroma(
    collection_name="user_corpus",
    embedding_function=embedding_model,
    persist_directory=CHROMA_PERSIST_DIRECTORY
)

market_vector_store = Chroma(
    collection_name="market_corpus",
    embedding_function=embedding_model,
    persist_directory=CHROMA_PERSIST_DIRECTORY
)


def add_resume_chunks(chunks, resume_id):

    ids = [
        f"{resume_id}_{i}"
        for i in range(len(chunks))
    ]

    user_vector_store.add_documents(
        documents=chunks,
        ids=ids
    )

    return len(chunks)


def add_job_chunks(chunks, job_id):

    ids = [
        f"{job_id}_{i}"
        for i in range(len(chunks))
    ]

    market_vector_store.add_documents(
        documents=chunks,
        ids=ids
    )

    return len(chunks)
