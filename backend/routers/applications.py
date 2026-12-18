
from datetime import datetime, timezone
from typing import Literal, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from backend.database import SessionLocal
from backend.models.application import Application
from backend.models.job import Job
from backend.models.resume import Resume
from backend.models.tailored_resume import TailoredResume


router = APIRouter(
    prefix="/applications",
    tags=["Application Tracking"]
)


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

ApplicationMethod = Literal["MANUAL", "KESTREL"]


class ApplicationApproval(BaseModel):
    approved: bool


class ApplicationCreate(BaseModel):
    company: str = Field(min_length=1)
    role: str = Field(min_length=1)

    job_id: Optional[int] = None
    resume_id: Optional[str] = None
    tailored_resume_id: Optional[int] = None

    job_url: Optional[str] = None
    application_method: ApplicationMethod = "MANUAL"
    status: ApplicationStatus = "SAVED"
    applied_at: Optional[datetime] = None
    notes: Optional[str] = None


class ApplicationUpdate(BaseModel):
    company: Optional[str] = None
    role: Optional[str] = None
    job_url: Optional[str] = None
    resume_id: Optional[str] = None
    tailored_resume_id: Optional[int] = None

    application_method: Optional[ApplicationMethod] = None
    status: Optional[ApplicationStatus] = None
    applied_at: Optional[datetime] = None
    notes: Optional[str] = None


def serialize_application(application):
    return {
        "id": application.id,
        "job_id": application.job_id,
        "resume_id": application.resume_id,
        "tailored_resume_id": application.tailored_resume_id,
        "company": application.company,
        "role": application.role,
        "job_url": application.job_url,
        "application_method": application.application_method,
        "status": application.status,
        "user_approved": application.user_approved,
        "approved_at": application.approved_at,
        "applied_at": application.applied_at,
        "notes": application.notes,
        "created_at": application.created_at,
        "updated_at": application.updated_at
    }


def validate_references(db, data):
    if data.get("job_id") is not None:
        if not db.query(Job).filter(Job.id == data["job_id"]).first():
            raise HTTPException(status_code=404, detail="Job not found")

    if data.get("resume_id") is not None:
        if not db.query(Resume).filter(
            Resume.resume_id == data["resume_id"]
        ).first():
            raise HTTPException(status_code=404, detail="Resume not found")

    if data.get("tailored_resume_id") is not None:
        if not db.query(TailoredResume).filter(
            TailoredResume.id == data["tailored_resume_id"]
        ).first():
            raise HTTPException(
                status_code=404,
                detail="Tailored resume not found"
            )


@router.post("")
def create_application(payload: ApplicationCreate):
    db: Session = SessionLocal()

    try:
        data = payload.model_dump()
        validate_references(db, data)

        if data["status"] == "APPLIED" and not data["applied_at"]:
            data["applied_at"] = datetime.now(timezone.utc)

        application = Application(**data)

        db.add(application)
        db.commit()
        db.refresh(application)

        return {
            "message": "Application created successfully",
            "application": serialize_application(application)
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


@router.get("")
def list_applications(
    status: Optional[ApplicationStatus] = None,
    limit: int = 20,
    offset: int = 0
):
    if limit < 1 or limit > 100 or offset < 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid pagination parameters"
        )

    db: Session = SessionLocal()

    try:
        query = db.query(Application)

        if status:
            query = query.filter(Application.status == status)

        applications = (
            query.order_by(Application.created_at.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )

        return {
            "total": query.count(),
            "applications": [
                serialize_application(application)
                for application in applications
            ]
        }

    finally:
        db.close()


@router.get("/{application_id}")
def get_application(application_id: int):
    db: Session = SessionLocal()

    try:
        application = db.query(Application).filter(
            Application.id == application_id
        ).first()

        if not application:
            raise HTTPException(
                status_code=404,
                detail="Application not found"
            )

        return serialize_application(application)

    finally:
        db.close()


@router.patch("/{application_id}")
def update_application(
    application_id: int,
    payload: ApplicationUpdate
):
    db: Session = SessionLocal()

    try:
        application = db.query(Application).filter(
            Application.id == application_id
        ).first()

        if not application:
            raise HTTPException(
                status_code=404,
                detail="Application not found"
            )

        data = payload.model_dump(exclude_unset=True)
        validate_references(db, data)

        for key, value in data.items():
            setattr(application, key, value)

        if (
            application.status == "APPLIED"
            and application.applied_at is None
        ):
            application.applied_at = datetime.now(timezone.utc)

        application.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(application)

        return {
            "message": "Application updated successfully",
            "application": serialize_application(application)
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


@router.patch("/{application_id}/approval")
def approve_application(
    application_id: int,
    payload: ApplicationApproval
):
    db: Session = SessionLocal()

    try:
        application = db.query(Application).filter(
            Application.id == application_id
        ).first()

        if not application:
            raise HTTPException(
                status_code=404,
                detail="Application not found"
            )

        if application.status != "READY_FOR_REVIEW":
            raise HTTPException(
                status_code=400,
                detail="Application must be READY_FOR_REVIEW before approval"
            )

        application.user_approved = payload.approved

        application.approved_at = (
            datetime.now(timezone.utc)
            if payload.approved
            else None
        )

        application.updated_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(application)

        return {
            "message": (
                "Application approved successfully"
                if payload.approved
                else "Application approval revoked"
            ),
            "application": serialize_application(application),
            "submitted": False
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


@router.delete("/{application_id}")
def delete_application(application_id: int):
    db: Session = SessionLocal()

    try:
        application = db.query(Application).filter(
            Application.id == application_id
        ).first()

        if not application:
            raise HTTPException(
                status_code=404,
                detail="Application not found"
            )

        db.delete(application)
        db.commit()

        return {
            "message": "Application deleted successfully"
        }

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()
