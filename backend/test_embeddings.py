
from backend.rag.embeddings import get_embedding_model

embeddings = get_embedding_model()

text = "I have experience building machine learning models."

vector = embeddings.embed_query(text)

print("Embedding generated successfully!")
print("Vector dimensions:", len(vector))
print("First 10 values:", vector[:10])
