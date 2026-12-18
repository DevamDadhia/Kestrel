
from backend.rag.retriever import retrieve_resume_context

resume_id = "753d28ea-f397-4629-b00b-989cd1fe9490"

query = "What machine learning projects has the candidate worked on?"

results = retrieve_resume_context(
    query=query,
    resume_id=resume_id,
    k=3
)

print("\nKestrel Semantic Search Results\n")

for i, result in enumerate(results, 1):

    print(f"\nResult {i}")
    print("-" * 50)
    print(result.page_content)
    print("Metadata:", result.metadata)
