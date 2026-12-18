
from langchain_groq import ChatGroq
from backend.config import GROQ_API_KEY, GROQ_MODEL

llm = ChatGroq(
    model=GROQ_MODEL,
    api_key=GROQ_API_KEY,
    temperature=0
)

response = llm.invoke(
    "Introduce yourself as the AI engine powering Kestrel in one sentence."
)

print("\nKestrel LLM Response:")
print(response.content)
