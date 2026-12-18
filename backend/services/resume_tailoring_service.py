
from backend.agents.resume_tailor import (
    tailor_resume,
    revise_resume
)

from backend.agents.resume_critic import audit_resume

from backend.agents.resume_evaluator import evaluate_resume


MAX_REVISION_ATTEMPTS = 2


def generate_tailored_resume(
    original_resume: str,
    job_description: str
) -> dict:

    if not original_resume.strip():
        raise ValueError("Original resume cannot be empty.")

    if not job_description.strip():
        raise ValueError("Job description cannot be empty.")

    # STEP 1: Generate initial tailored resume
    tailored_resume = tailor_resume(
        resume=original_resume,
        job_description=job_description
    )

    # STEP 2: Independent factual audit
    audit_report = audit_resume(
        original_resume=original_resume,
        tailored_resume=tailored_resume
    )

    revision_attempts = 0

    # STEP 3: Correct unsupported claims
    while (
        audit_report["status"] == "FAIL"
        and revision_attempts < MAX_REVISION_ATTEMPTS
    ):

        revision_attempts += 1

        tailored_resume = revise_resume(
            original_resume=original_resume,
            job_description=job_description,
            tailored_resume=tailored_resume,
            issues=audit_report["issues"]
        )

        # STEP 4: Audit the revised resume again
        audit_report = audit_resume(
            original_resume=original_resume,
            tailored_resume=tailored_resume
        )

    # STEP 5: Determine factual review status
    if audit_report["status"] == "PASS":
        review_status = "READY_FOR_USER_REVIEW"
    else:
        review_status = "NEEDS_MANUAL_REVIEW"

    # STEP 6: Evaluate quality only after factual audit passes
    evaluation_report = None

    if audit_report["status"] == "PASS":

        evaluation_report = evaluate_resume(
            original_resume=original_resume,
            job_description=job_description,
            tailored_resume=tailored_resume
        )

    # STEP 7: Return complete result
    return {
        "tailored_resume": tailored_resume,
        "audit_report": audit_report,
        "evaluation_report": evaluation_report,
        "revision_attempts": revision_attempts,
        "review_status": review_status,
        "user_approved": False,
        "user_approval_required": True
    }
