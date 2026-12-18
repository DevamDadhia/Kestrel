
import json

from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

from backend.config import GROQ_API_KEY, GROQ_MODEL


# ============================
# LLM INITIALIZATION
# ============================

llm = ChatGroq(
    model=GROQ_MODEL,
    api_key=GROQ_API_KEY,
    temperature=0
)


# ============================
# RESUME EVALUATION PROMPT
# ============================

evaluation_prompt = ChatPromptTemplate.from_template("""
You are Kestrel's Resume Quality Evaluator.

Evaluate the tailored resume against the job description.

ORIGINAL RESUME:
{original_resume}

JOB DESCRIPTION:
{job_description}

TAILORED RESUME:
{tailored_resume}

Evaluate these five dimensions:

1. Relevance:
How relevant is the resume to the target role?

2. Keyword Coverage:
How well does it cover relevant skills and requirements
that are actually supported by the original resume?

3. Readability:
Is the language clear, concise and professional?

4. Structure:
Are sections organized and easy to scan?

5. Evidence:
Are the important claims supported by the original resume?

SCORING RULES:

- Give each dimension a score from 0 to 100.
- Do not reward fabricated skills or experience.
- Do not assume a skill exists just because it appears in
  the job description.
- Do not penalize the candidate for lacking a skill.
- Evaluate the quality of presentation, not the candidate's worth.
- Explain weaknesses honestly.
- The overall score should reflect all five dimensions.

Return ONLY valid JSON in this exact structure:

{{
    "overall_score": 0,
    "dimension_scores": {{
        "relevance": 0,
        "keyword_coverage": 0,
        "readability": 0,
        "structure": 0,
        "evidence": 0
    }},
    "strengths": [],
    "improvements": [],
    "summary": ""
}}
""")


evaluation_chain = evaluation_prompt | llm | StrOutputParser()


# ============================
# RESUME EVALUATION FUNCTION
# ============================

def evaluate_resume(
    original_resume: str,
    job_description: str,
    tailored_resume: str
) -> dict:

    if not original_resume.strip():
        raise ValueError("Original resume cannot be empty.")

    if not job_description.strip():
        raise ValueError("Job description cannot be empty.")

    if not tailored_resume.strip():
        raise ValueError("Tailored resume cannot be empty.")

    response = evaluation_chain.invoke({
        "original_resume": original_resume,
        "job_description": job_description,
        "tailored_resume": tailored_resume
    })

    # Parse JSON response
    try:
        result = json.loads(response)

    except json.JSONDecodeError as error:
        raise ValueError(
            "Resume Evaluator returned invalid JSON."
        ) from error

    # Validate response structure
    if not isinstance(result, dict):
        raise ValueError("Invalid evaluation structure.")

    required_dimensions = {
        "relevance",
        "keyword_coverage",
        "readability",
        "structure",
        "evidence"
    }

    # Validate overall score
    overall_score = result.get("overall_score")

    if (
        not isinstance(overall_score, int)
        or isinstance(overall_score, bool)
        or not 0 <= overall_score <= 100
    ):
        raise ValueError("Invalid overall score.")

    # Validate dimension scores
    scores = result.get("dimension_scores")

    if not isinstance(scores, dict):
        raise ValueError("Invalid dimension scores.")

    if not required_dimensions.issubset(scores):
        raise ValueError("Missing evaluation dimensions.")

    for dimension in required_dimensions:

        score = scores[dimension]

        if (
            not isinstance(score, int)
            or isinstance(score, bool)
            or not 0 <= score <= 100
        ):
            raise ValueError(
                f"Invalid score for {dimension}."
            )

    # Validate strengths and improvements
    if not isinstance(result.get("strengths"), list):
        raise ValueError("Strengths must be a list.")

    if not isinstance(result.get("improvements"), list):
        raise ValueError("Improvements must be a list.")

    if not isinstance(result.get("summary"), str):
        raise ValueError("Invalid evaluation summary.")

    return result
