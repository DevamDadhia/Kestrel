
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

from backend.config import GROQ_API_KEY, GROQ_MODEL
from backend.rag.retriever import retrieve_resume_context


llm = ChatGroq(
    model=GROQ_MODEL,
    api_key=GROQ_API_KEY,
    temperature=0
)


prompt = ChatPromptTemplate.from_template("""
You are Kestrel, an intelligent AI career coach.

Answer the user's question using ONLY the resume context provided below.

Rules:
1. Do not invent skills, projects, experience, or qualifications.
2. If the answer is not present in the context, clearly say so.
3. Give clear, structured and useful answers.
4. Use the candidate's actual experience when making recommendations.

Resume Context:
{context}

User Question:
{question}

Answer:
""")


career_coach_chain = prompt | llm | StrOutputParser()


def ask_career_coach(query: str, resume_id: str):

    documents = retrieve_resume_context(
        query=query,
        resume_id=resume_id,
        k=4
    )

    if not documents:
        return "I couldn't find relevant information in this resume."

    context = "\n\n".join(
        document.page_content for document in documents
    )

    response = career_coach_chain.invoke({
        "context": context,
        "question": query
    })

    return response
