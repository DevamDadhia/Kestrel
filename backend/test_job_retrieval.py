
from backend.rag.retriever import retrieve_job_context

query = "What technical skills are required for this AI Engineer internship?"

results = retrieve_job_context(
    query=query,
    k=4
)

print("\n========== JOB DESCRIPTION RETRIEVAL ==========\n")

for i, result in enumerate(results, 1):
    print(f"\nResult {i}")
    print("-" * 50)
    print(result.page_content)
    print("Metadata:", result.metadata)
