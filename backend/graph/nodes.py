
from backend.models.application import Application
from backend.graph.state import KestrelState

import re

from backend.database import SessionLocal
from backend.services.job_storage import get_stored_jobs


def classify_request(state: KestrelState) -> dict:
    query = state.get("user_query", "").lower()

    job_search_keywords = [
        "find", "search", "discover", "look for",
        "job opening", "job openings", "vacancies",
        "internship", "internships", "job opportunities"
    ]

    skill_gap_keywords = [
        "skill gap", "missing skills",
        "analyze my skills", "skills required",
        "skills am i missing", "skill analysis"
    ]

    resume_keywords = [
        "tailor resume", "tailor my resume",
        "customize resume", "customize my resume",
        "adapt my resume", "improve my resume",
        "optimize my resume", "resume tailoring",
        "make my resume better"
    ]

    application_keywords = [
        "my applications", "application status",
        "track applications", "track my applications",
        "application tracking"
    ]

    if any(k in query for k in resume_keywords):
        intent = "RESUME_TAILORING"
    elif any(k in query for k in skill_gap_keywords):
        intent = "SKILL_GAP_ANALYSIS"
    elif any(k in query for k in application_keywords):
        intent = "APPLICATION_TRACKING"
    elif any(k in query for k in job_search_keywords):
        intent = "JOB_SEARCH"
    else:
        intent = "CAREER_ASSISTANCE"

    return {
        "intent": intent,
        "messages": [f"Request classified as {intent}"]
    }


def handle_unknown_request(state: KestrelState) -> dict:
    return {
        "next_action": "CLARIFY",
        "messages": [
            "Please clarify what you'd like Kestrel to help you with."
        ]
    }


def route_request(state: KestrelState) -> str:
    routes = {
        "JOB_SEARCH": "job_search",
        "SKILL_GAP_ANALYSIS": "skill_gap_analysis",
        "RESUME_TAILORING": "resume_tailoring",
        "APPLICATION_TRACKING": "application_tracking",
        "CAREER_ASSISTANCE": "handle_unknown"
    }

    return routes.get(
        state.get("intent", "CAREER_ASSISTANCE"),
        "handle_unknown"
    )


def job_search_node(state: KestrelState) -> dict:
    user_query = state.get("user_query", "").lower().strip()

    keyword = re.sub(
        r"^(please\s+)?(find|search|discover|look for)\s+(me\s+)?",
        "",
        user_query
    )

    keyword = re.sub(
        r"\s+(jobs?|job openings|vacancies|internships?)$",
        "",
        keyword
    ).strip()

    db = SessionLocal()

    try:
        jobs = get_stored_jobs(
            db=db,
            keyword=keyword or None,
            freshness="all",
            limit=10,
            offset=0
        )

        job_results = [
            {
                "id": job.id,
                "title": job.title,
                "company": job.company,
                "location": job.location,
                "description": job.description,
                "job_type": job.job_type,
                "url": job.url,
                "freshness_status": job.freshness_status
            }
            for job in jobs
        ]

        return {
            "job_results": job_results,
            "messages": [
                f"Job search completed. Found {len(job_results)} stored jobs."
            ],
            "next_action": "DISPLAY_JOBS"
        }

    except Exception as error:
        return {
            "error": str(error),
            "job_results": [],
            "messages": ["Job search failed."]
        }

    finally:
        db.close()


def skill_gap_node(state: KestrelState) -> dict:
    resume_id = state.get("resume_id")
    job_id = state.get("job_id")

    if not resume_id or not job_id:
        return {
            "next_action": "REQUEST_SKILL_GAP_INPUT",
            "messages": [
                "Please select a resume and a job before running skill gap analysis."
            ]
        }

    try:
        from backend.agents.skill_gap_analyzer import analyze_skill_gap

        analysis = analyze_skill_gap(
            resume_id=str(resume_id),
            job_id=str(job_id)
        )

        return {
            "skill_gap_analysis": analysis,
            "next_action": "DISPLAY_SKILL_GAP",
            "messages": ["Skill gap analysis completed."]
        }

    except Exception as error:
        return {
            "error": str(error),
            "next_action": "SKILL_GAP_FAILED",
            "messages": ["Skill gap analysis failed."]
        }


def resume_tailoring_node(state: KestrelState) -> dict:
    from backend.models.resume import Resume
    from backend.models.job import Job
    from backend.services.resume_tailoring_service import generate_tailored_resume

    resume_id = state.get("resume_id")
    job_id = state.get("job_id")

    if not resume_id or not job_id:
        return {
            "next_action": "REQUEST_RESUME_TAILORING_INPUT",
            "messages": [
                "Please select a resume and a job before tailoring."
            ]
        }

    db = SessionLocal()

    try:
        resume = db.query(Resume).filter(
            Resume.resume_id == str(resume_id)
        ).first()

        job = db.query(Job).filter(
            Job.id == int(job_id)
        ).first()

        if not resume:
            return {
                "next_action": "RESUME_NOT_FOUND",
                "messages": ["Selected resume was not found."]
            }

        if not job:
            return {
                "next_action": "JOB_NOT_FOUND",
                "messages": ["Selected job was not found."]
            }

        if not resume.extracted_text or not job.description:
            return {
                "next_action": "INSUFFICIENT_DATA",
                "messages": [
                    "Resume text or job description is missing."
                ]
            }

        result = generate_tailored_resume(
            original_resume=resume.extracted_text,
            job_description=job.description
        )

        return {
            "tailored_resume": result,
            "resume_audit": result.get("audit_report"),
            "resume_evaluation": result.get("evaluation_report"),
            "approval_required": True,
            "user_approved": False,
            "next_action": "DISPLAY_TAILORED_RESUME",
            "messages": [
                "Resume tailoring completed. User review and approval required."
            ]
        }

    except Exception as error:
        return {
            "error": str(error),
            "next_action": "RESUME_TAILORING_FAILED",
            "messages": ["Resume tailoring failed."]
        }

    finally:
        db.close()


def application_tracking_node(state: KestrelState) -> dict:
    db = SessionLocal()

    try:
        query = db.query(Application)

        application_id = state.get("application_id")

        if application_id:
            query = query.filter(Application.id == application_id)

        applications = query.order_by(
            Application.created_at.desc()
        ).all()

        application_results = [
            {
                "id": app.id,
                "company": app.company,
                "role": app.role,
                "job_url": app.job_url,
                "application_method": app.application_method,
                "status": app.status,
                "user_approved": app.user_approved,
                "approved_at": (
                    app.approved_at.isoformat()
                    if app.approved_at else None
                ),
                "applied_at": (
                    app.applied_at.isoformat()
                    if app.applied_at else None
                ),
                "created_at": (
                    app.created_at.isoformat()
                    if app.created_at else None
                ),
                "notes": app.notes
            }
            for app in applications
        ]

        return {
            "application_results": application_results,
            "messages": [
                f"Application tracking completed. Found {len(application_results)} applications."
            ],
            "next_action": "DISPLAY_APPLICATIONS"
        }

    except Exception as error:
        return {
            "error": str(error),
            "application_results": [],
            "messages": ["Application tracking failed."]
        }

    finally:
        db.close()


def career_assistance_node(state: KestrelState) -> dict:
    return {
        "next_action": "CLARIFY",
        "messages": ["General career assistance selected."]
    }
