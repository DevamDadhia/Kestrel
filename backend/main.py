
import os
import uuid
import shutil

from fastapi import (
    FastAPI,
    UploadFile,
    File,
    Form,
    HTTPException
)
from fastapi.middleware.cors import CORSMiddleware
from backend.database import engine, SessionLocal, Base
from backend.models.application import Application
from backend.routers.applications import router as applications_router

# Database models
from backend.models.resume import Resume
from backend.models.job import Job
from backend.models.preference import CareerPreference
from backend.models.tailored_resume import TailoredResume
# Services
from backend.services.resume_service import extract_text_from_pdf
from backend.routers.orchestrator import router as orchestrator_router
# API routers
from backend.routers.jobs import router as jobs_router
from backend.routers.preferences import router as preferences_router
from backend.routers.resume_tailoring import router as resume_tailoring_router
from backend.routers.automation import router as automation_router
app = FastAPI(
    title="Kestrel API",
    version="0.1.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================
# REGISTER API ROUTERS
# ============================

app.include_router(jobs_router)
app.include_router(preferences_router)
app.include_router(resume_tailoring_router)
app.include_router(applications_router)
app.include_router(automation_router)
app.include_router(orchestrator_router)
# ============================
# DATABASE INITIALIZATION
# ============================

Base.metadata.create_all(bind=engine)


# ============================
# RESUME STORAGE
# ============================

RESUME_DIR = "data/resumes"
os.makedirs(RESUME_DIR, exist_ok=True)


# ============================
# HOME
# ============================

@app.get("/")
def home():
    return {
        "message": "Kestrel API is running!"
    }


# ============================
# RESUME VAULT ENDPOINTS
# ============================

@app.post("/resumes/upload")
async def upload_resume(
    file: UploadFile = File(...),
    resume_type: str = Form(...)
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported"
        )

    resume_id = str(uuid.uuid4())

    file_path = os.path.join(
        RESUME_DIR,
        f"{resume_id}.pdf"
    )

    db = SessionLocal()

    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        extracted_text = extract_text_from_pdf(file_path)

        if not extracted_text.strip():
            raise HTTPException(
                status_code=400,
                detail="No readable text found in PDF"
            )

        resume = Resume(
            resume_id=resume_id,
            filename=file.filename,
            resume_type=resume_type,
            file_path=file_path,
            extracted_text=extracted_text
        )

        db.add(resume)
        db.commit()

        return {
            "message": "Resume uploaded successfully",
            "resume_id": resume_id,
            "filename": file.filename,
            "resume_type": resume_type
        }

    except HTTPException:
        db.rollback()

        if os.path.exists(file_path):
            os.remove(file_path)

        raise

    except Exception as error:
        db.rollback()

        if os.path.exists(file_path):
            os.remove(file_path)

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )

    finally:
        db.close()
        await file.close()


@app.get("/resumes")
def list_resumes():
    db = SessionLocal()

    try:
        resumes = db.query(Resume).all()

        return [
            {
                "resume_id": resume.resume_id,
                "filename": resume.filename,
                "resume_type": resume.resume_type,
                "uploaded_at": resume.uploaded_at
            }
            for resume in resumes
        ]

    finally:
        db.close()


@app.get("/resumes/{resume_id}")
def get_resume(resume_id: str):
    db = SessionLocal()

    try:
        resume = db.query(Resume).filter(
            Resume.resume_id == resume_id
        ).first()

        if not resume:
            raise HTTPException(
                status_code=404,
                detail="Resume not found"
            )

        return {
            "resume_id": resume.resume_id,
            "filename": resume.filename,
            "resume_type": resume.resume_type,
            "extracted_text": resume.extracted_text
        }

    finally:
        db.close()


@app.delete("/resumes/{resume_id}")
def delete_resume(resume_id: str):
    db = SessionLocal()

    try:
        resume = db.query(Resume).filter(
            Resume.resume_id == resume_id
        ).first()

        if not resume:
            raise HTTPException(
                status_code=404,
                detail="Resume not found"
            )

        if os.path.exists(resume.file_path):
            os.remove(resume.file_path)

        db.delete(resume)
        db.commit()

        return {
            "message": "Resume deleted successfully"
        }

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()
