
from unittest.mock import patch

from backend.services.resume_tailoring_service import (
    generate_tailored_resume
)


ORIGINAL_RESUME = """
Python developer.
Built a Movie Recommendation System using Python.
Knowledge of SQL and Machine Learning.
"""

JOB_DESCRIPTION = """
Looking for a Python developer with SQL,
Machine Learning and REST API experience.
"""


def test_successful_tailoring_without_revision():

    with patch(
        "backend.services.resume_tailoring_service.tailor_resume",
        return_value="Python developer with ML and SQL experience."
    ), patch(
        "backend.services.resume_tailoring_service.audit_resume",
        return_value={
            "status": "PASS",
            "risk_level": "LOW",
            "issues": [],
            "summary": "All claims are supported."
        }
    ):

        result = generate_tailored_resume(
            ORIGINAL_RESUME,
            JOB_DESCRIPTION
        )

    assert result["review_status"] == "READY_FOR_USER_REVIEW"
    assert result["revision_attempts"] == 0
    assert result["user_approval_required"] is True


def test_failed_audit_triggers_revision():

    with patch(
        "backend.services.resume_tailoring_service.tailor_resume",
        return_value="Python developer with 5 years of experience."
    ), patch(
        "backend.services.resume_tailoring_service.audit_resume",
        side_effect=[
            {
                "status": "FAIL",
                "risk_level": "HIGH",
                "issues": [
                    {"claim": "5 years of experience",
                     "reason": "Not present in original resume.",
                     "severity": "HIGH"}
                ],
                "summary": "Unsupported experience claim."
            },
            {
                "status": "PASS",
                "risk_level": "LOW",
                "issues": [],
                "summary": "Corrected resume passed."
            }
        ]
    ), patch(
        "backend.services.resume_tailoring_service.revise_resume",
        return_value="Python developer with ML and SQL experience."
    ):

        result = generate_tailored_resume(
            ORIGINAL_RESUME,
            JOB_DESCRIPTION
        )

    assert result["revision_attempts"] == 1
    assert result["review_status"] == "READY_FOR_USER_REVIEW"


def test_maximum_revision_attempts():

    failed_audit = {
        "status": "FAIL",
        "risk_level": "HIGH",
        "issues": [
            {
                "claim": "Unsupported claim",
                "reason": "Not supported by original resume.",
                "severity": "HIGH"
            }
        ],
        "summary": "Unsupported claims remain."
    }

    with patch(
        "backend.services.resume_tailoring_service.tailor_resume",
        return_value="Tailored resume."
    ), patch(
        "backend.services.resume_tailoring_service.audit_resume",
        return_value=failed_audit
    ), patch(
        "backend.services.resume_tailoring_service.revise_resume",
        return_value="Revised resume."
    ) as mock_revision:

        result = generate_tailored_resume(
            ORIGINAL_RESUME,
            JOB_DESCRIPTION
        )

    assert result["revision_attempts"] == 2
    assert mock_revision.call_count == 2
    assert result["review_status"] == "NEEDS_MANUAL_REVIEW"
    assert result["user_approval_required"] is True


def test_empty_resume_is_rejected():

    try:
        generate_tailored_resume("", JOB_DESCRIPTION)
        assert False, "Expected ValueError"

    except ValueError:
        assert True
