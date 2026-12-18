
from datetime import datetime, timezone
from typing import Optional, Literal

from fastmcp import FastMCP
from sqlalchemy import or_

from backend.database import SessionLocal
from backend.models.application import Application
from backend.models.job import Job
from backend.models.resume import Resume
from backend.agents.skill_gap_analyzer import analyze_skill_gap
mcp = FastMCP("Kestrel")

from backend.models.tailored_resume import TailoredResume
ApplicationStatus = Literal[
    "SAVED",
    "PREPARING",
    "READY_FOR_REVIEW",
    "APPLIED",
    "INTERVIEW",
    "REJECTED",
    "OFFER",
    "WITHDRAWN"
]


@mcp.tool
def get_applications(
    status: Optional[str] = None,
    limit: int = 20
) -> dict:
    """Retrieve applications tracked in Kestrel."""

    if limit < 1 or limit > 100:
        return {"error": "Limit must be between 1 and 100"}

    db = SessionLocal()

    try:
        query = db.query(Application)

        if status:
            query = query.filter(Application.status == status)

        applications = (
            query.order_by(Application.created_at.desc())
            .limit(limit)
            .all()
        )

        return {
            "total": len(applications),
            "applications": [
                {
                    "id": app.id,
                    "company": app.company,
                    "role": app.role,
                    "status": app.status,
                    "user_approved": app.user_approved,
                    "job_url": app.job_url,
                    "created_at": (
                        app.created_at.isoformat()
                        if app.created_at else None
                    )
                }
                for app in applications
            ]
        }

    finally:
        db.close()


@mcp.tool
def get_resume_details(resume_id: str) -> dict:
    """Retrieve metadata and extracted text for a specific resume."""

    db = SessionLocal()

    try:
        resume = db.query(Resume).filter(
            Resume.resume_id == resume_id
        ).first()

        if not resume:
            return {"error": "Resume not found"}

        return {
            "success": True,
            "resume_id": resume.resume_id,
            "filename": resume.filename,
            "resume_type": resume.resume_type,
            "extracted_text": resume.extracted_text,
            "uploaded_at": (
                resume.uploaded_at.isoformat()
                if resume.uploaded_at else None
            )
        }

    finally:
        db.close()


@mcp.tool
def get_tailored_resume(tailored_resume_id: int) -> dict:
    """Retrieve a tailored resume with its audit and evaluation reports."""

    db = SessionLocal()

    try:
        tailored = db.query(TailoredResume).filter(
            TailoredResume.id == tailored_resume_id
        ).first()

        if not tailored:
            return {"error": "Tailored resume not found"}

        return {
            "success": True,
            "id": tailored.id,
            "resume_id": tailored.resume_id,
            "tailored_content": tailored.tailored_content,
            "audit_report": tailored.audit_report,
            "evaluation_report": tailored.evaluation_report,
            "revision_attempts": tailored.revision_attempts,
            "review_status": tailored.review_status,
            "user_approved": tailored.user_approved,
            "created_at": (
                tailored.created_at.isoformat()
                if tailored.created_at else None
            )
        }

    finally:
        db.close()


@mcp.tool
def search_jobs(
    query: str = "",
    location: Optional[str] = None,
    limit: int = 10
) -> dict:
    """Search jobs already stored in Kestrel's database."""

    if limit < 1 or limit > 50:
        return {"error": "Limit must be between 1 and 50"}

    db = SessionLocal()

    try:
        jobs_query = db.query(Job)

        if query.strip():
            search_term = f"%{query.strip()}%"
            jobs_query = jobs_query.filter(
                or_(
                    Job.title.ilike(search_term),
                    Job.company.ilike(search_term),
                    Job.description.ilike(search_term)
                )
            )

        if location and location.strip():
            jobs_query = jobs_query.filter(
                Job.location.ilike(f"%{location.strip()}%")
            )

        jobs = jobs_query.limit(limit).all()

        return {
            "total": len(jobs),
            "jobs": [
                {
                    "id": job.id,
                    "title": job.title,
                    "company": job.company,
                    "location": job.location,
                    "url": job.url,
                    "freshness_status": job.freshness_status
                }
                for job in jobs
            ]
        }

    finally:
        db.close()

@mcp.tool
def get_job_details(job_id: int) -> dict:
    """Retrieve complete details for a specific job stored in Kestrel."""
    db = SessionLocal()
    try:
        job = db.query(Job).filter(Job.id == job_id).first()

        if not job:
            return {"error": "Job not found"}

        return {
            "success": True,
            "id": job.id,
            "external_id": job.external_id,
            "source": job.source,
            "title": job.title,
            "company": job.company,
            "location": job.location,
            "description": job.description,
            "salary_min": job.salary_min,
            "salary_max": job.salary_max,
            "salary_is_predicted": job.salary_is_predicted,
            "job_type": job.job_type,
            "contract_type": job.contract_type,
            "category": job.category,
            "posted_at": job.posted_at.isoformat() if job.posted_at else None,
            "url": job.url,
            "freshness_status": job.freshness_status,
            "first_seen_at": job.first_seen_at.isoformat() if job.first_seen_at else None,
            "last_seen_at": job.last_seen_at.isoformat() if job.last_seen_at else None
        }

    finally:
        db.close()
@mcp.tool
def get_skill_gap_analysis(resume_id: str, job_id: int) -> dict:
    """Analyze skill gaps between a resume and a stored job."""
    db = SessionLocal()

    try:
        resume = db.query(Resume).filter(
            Resume.resume_id == resume_id
        ).first()

        if not resume:
            return {"error": "Resume not found"}

        job = db.query(Job).filter(
            Job.id == job_id
        ).first()

        if not job:
            return {"error": "Job not found"}

    finally:
        db.close()

    try:
        result = analyze_skill_gap(
            resume_id=resume_id,
            job_id=job_id
        )

        return {
            "success": True,
            "resume_id": resume_id,
            "job_id": job_id,
            "analysis": result
        }

    except Exception as error:
        return {"error": str(error)}
    
@mcp.tool
def update_application_status(
    application_id: int,
    status: ApplicationStatus
) -> dict:
    """Update the tracking status of an existing application."""

    db = SessionLocal()

    try:
        application = db.query(Application).filter(
            Application.id == application_id
        ).first()

        if not application:
            return {"error": "Application not found"}

        # Human approval safeguard
        if (
            status == "APPLIED"
            and application.application_method == "KESTREL"
            and not application.user_approved
        ):
            return {
                "error": (
                    "User approval is required before marking "
                    "a Kestrel-managed application as APPLIED."
                )
            }

        application.status = status

        if status == "APPLIED" and application.applied_at is None:
            application.applied_at = datetime.now(timezone.utc)

        application.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(application)

        return {
            "success": True,
            "application_id": application.id,
            "company": application.company,
            "role": application.role,
            "status": application.status
        }

    except Exception as error:
        db.rollback()
        return {"error": str(error)}

    finally:
        db.close()


if __name__ == "__main__":
    mcp.run()
