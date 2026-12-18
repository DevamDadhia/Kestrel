
from backend.rag.ingestion import ingest_job_description

result = ingest_job_description(
    job_id="ai_engineer_intern_001",
    file_path="data/job_descriptions/ai_engineer_intern.txt"
)

print(result)
