
from backend.graph.workflow import kestrel_graph


def run_kestrel(
    user_query: str,
    resume_id: str = None,
    job_id: int = None,
    application_id: int = None
) -> dict:
    """Run Kestrel's agentic workflow for a user request."""

    initial_state = {
        "user_query": user_query,
        "resume_id": resume_id,
        "job_id": job_id,
        "application_id": application_id,
        "messages": [],
        "approval_required": False,
        "user_approved": False
    }

    result = kestrel_graph.invoke(initial_state)

    return {
        "intent": result.get("intent"),
        "messages": result.get("messages", []),
        "next_action": result.get("next_action"),
        "error": result.get("error"),
        "job_results": result.get("job_results", []),
        "application_results": result.get("application_results", []),
        "skill_gap_analysis": result.get("skill_gap_analysis"),
        "tailored_resume": result.get("tailored_resume"),
        "resume_audit": result.get("resume_audit"),
        "resume_evaluation": result.get("resume_evaluation"),
        "approval_required": result.get("approval_required", False),
        "user_approved": result.get("user_approved", False)
    }
