
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_groq import ChatGroq

from backend.config import GROQ_API_KEY, GROQ_MODEL

from backend.rag.retriever import (
    retrieve_resume_context,
    retrieve_job_context
)


llm = ChatGroq(
    model=GROQ_MODEL,
    api_key=GROQ_API_KEY,
    temperature=0
)


prompt = ChatPromptTemplate.from_template("""
You are Kestrel's AI Skill Gap Analyzer.

Compare the candidate's resume against the job description.

CANDIDATE RESUME:
{resume_context}

JOB DESCRIPTION:
{job_context}

Provide your analysis using these sections:

1. MATCHING SKILLS
Identify skills supported by the resume that match job requirements.

2. MISSING SKILLS
Identify required skills not evidenced in the resume.
Do not assume that absence of evidence means the candidate
definitely lacks the skill.

3. PARTIALLY DEMONSTRATED SKILLS
Identify skills where the resume shows some relevant exposure
but insufficient evidence of proficiency.

4. RECOMMENDATIONS
Give practical recommendations to improve job readiness.

5. OVERALL ASSESSMENT
Give a qualitative assessment of the candidate's alignment
with this role. Do not invent a numerical score.

Be evidence-based. Never fabricate candidate experience.
""")


skill_gap_chain = prompt | llm | StrOutputParser()


def analyze_skill_gap(resume_id: str, job_id: str):

    resume_docs = retrieve_resume_context(
        query="Candidate technical skills, projects, experience and qualifications",
        resume_id=resume_id,
        k=5
    )

    job_docs = retrieve_job_context(
        query="Required and preferred technical skills, qualifications and responsibilities",
        job_id=job_id,
        k=5
    )

    if not resume_docs:
        return "No relevant resume information was retrieved."

    if not job_docs:
        return "No relevant job description information was retrieved."

    resume_context = "\n\n".join(
        doc.page_content for doc in resume_docs
    )

    job_context = "\n\n".join(
        doc.page_content for doc in job_docs
    )

    return skill_gap_chain.invoke({
        "resume_context": resume_context,
        "job_context": job_context
    })
