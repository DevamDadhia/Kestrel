
from backend.rag.ingestion import ingest_resume

result = ingest_resume(
    resume_id="753d28ea-f397-4629-b00b-989cd1fe9490",
    file_path="data/resumes/753d28ea-f397-4629-b00b-989cd1fe9490.pdf"
)

print(result)
