
from fastapi import APIRouter, HTTPException, Body
from pydantic import BaseModel, Field

from backend.database import SessionLocal
from backend.models.resume import Resume
from backend.models.tailored_resume import TailoredResume
from backend.services.resume_tailoring_service import generate_tailored_resume


router = APIRouter(
    prefix="/resumes",
    tags=["Resume Tailoring"]
)


class ResumeTailoringRequest(BaseModel):
    resume_id: str
    job_description: str = Field(min_length=20)


def format_tailored_resume(record):
    return {
        "tailored_resume_id": record.id,
        "resume_id": record.resume_id,
        "job_description": record.job_description,
        "tailored_resume": record.tailored_content,
        "audit_report": record.audit_report,
        "evaluation_report": record.evaluation_report,
        "revision_attempts": record.revision_attempts,
        "review_status": record.review_status,
        "user_approved": record.user_approved,
        "created_at": record.created_at
    }


@router.post("/tailor")
def tailor_uploaded_resume(request: ResumeTailoringRequest):

    db = SessionLocal()

    try:
        resume = db.query(Resume).filter(
            Resume.resume_id == request.resume_id
        ).first()

        if not resume:
            raise HTTPException(404, "Resume not found.")

        if not resume.extracted_text:
            raise HTTPException(
                400,
                "Selected resume has no extracted text."
            )

        result = generate_tailored_resume(
            original_resume=resume.extracted_text,
            job_description=request.job_description
        )

        saved_resume = TailoredResume(
            resume_id=resume.resume_id,
            job_description=request.job_description,
            tailored_content=result["tailored_resume"],
            audit_report=result["audit_report"],
            evaluation_report=result["evaluation_report"],
            revision_attempts=result["revision_attempts"],
            review_status=result["review_status"],
            user_approved=False
        )

        db.add(saved_resume)
        db.commit()
        db.refresh(saved_resume)

        return {
            "message": "Resume tailoring completed and saved.",
            "tailored_resume_id": saved_resume.id,
            "resume_id": resume.resume_id,
            "original_filename": resume.filename,
            **result
        }

    except HTTPException:
        db.rollback()
        raise

    except ValueError as error:
        db.rollback()
        raise HTTPException(400, detail=str(error))

    except Exception:
        db.rollback()
        raise HTTPException(
            500,
            "Resume tailoring failed. Please try again."
        )

    finally:
        db.close()


@router.get("/{resume_id}/tailored")
def list_tailored_resumes(resume_id: str):

    db = SessionLocal()

    try:
        resume = db.query(Resume).filter(
            Resume.resume_id == resume_id
        ).first()

        if not resume:
            raise HTTPException(404, "Resume not found.")

        records = db.query(TailoredResume).filter(
            TailoredResume.resume_id == resume_id
        ).order_by(
            TailoredResume.created_at.desc()
        ).all()

        return {
            "resume_id": resume_id,
            "total_versions": len(records),
            "versions": [
                {
                    "tailored_resume_id": record.id,
                    "review_status": record.review_status,
                    "revision_attempts": record.revision_attempts,
                    "user_approved": record.user_approved,
                    "created_at": record.created_at
                }
                for record in records
            ]
        }

    finally:
        db.close()


@router.get("/tailored/{tailored_resume_id}")
def get_tailored_resume(tailored_resume_id: int):

    db = SessionLocal()

    try:
        record = db.query(TailoredResume).filter(
            TailoredResume.id == tailored_resume_id
        ).first()

        if not record:
            raise HTTPException(404, "Tailored resume not found.")

        return format_tailored_resume(record)

    finally:
        db.close()


@router.patch("/tailored/{tailored_resume_id}/approval")
def update_tailored_resume_approval(
    tailored_resume_id: int,
    approved: bool = Body(..., embed=True)
):

    db = SessionLocal()

    try:
        record = db.query(TailoredResume).filter(
            TailoredResume.id == tailored_resume_id
        ).first()

        if not record:
            raise HTTPException(404, "Tailored resume not found.")

        if approved:
            audit_status = (
                record.audit_report.get("status")
                if isinstance(record.audit_report, dict)
                else None
            )

            if (
                audit_status != "PASS"
                or record.review_status != "READY_FOR_USER_REVIEW"
            ):
                raise HTTPException(
                    409,
                    "This resume has not passed the required audit."
                )

        record.user_approved = approved

        db.commit()
        db.refresh(record)

        return {
            "message": (
                "Tailored resume approved."
                if approved
                else "Tailored resume rejected."
            ),
            "tailored_resume_id": record.id,
            "user_approved": record.user_approved
        }

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()
