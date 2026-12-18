
from typing import TypedDict, Optional, Any


class KestrelState(TypedDict, total=False):
    # User request
    user_query: str
    intent: str

    # Selected resources
    resume_id: str
    job_id: int
    application_id: int

    # Retrieved information
    resume_context: Optional[str]
    job_context: Optional[str]
    job_results: list[dict]
    application_results: list[dict]

    # Analysis
    skill_gap_analysis: Optional[dict]
    job_match_results: Optional[list[dict]]

    # Resume preparation
    tailored_resume: Optional[dict]
    resume_audit: Optional[dict]
    resume_evaluation: Optional[dict]

    # Workflow control
    next_action: str
    approval_required: bool
    user_approved: bool

    # Final response
    messages: list[str]
    error: Optional[str]
    application_results: list[dict]