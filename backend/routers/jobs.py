
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.database import SessionLocal
from backend.models.job import Job
from backend.models.preference import CareerPreference

from backend.services.adzuna_client import search_adzuna_jobs
from backend.services.job_storage import save_jobs, get_stored_jobs
from backend.services.job_matching import rank_jobs


router = APIRouter(prefix="/jobs", tags=["Job Discovery"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def serialize_job(job):
    return {
        "id": job.id,
        "external_id": job.external_id,
        "source": job.source,
        "title": job.title,
        "company": job.company,
        "location": job.location,
        "description": job.description,
        "salary_min": job.salary_min,
        "salary_max": job.salary_max,
        "job_type": job.job_type,
        "contract_type": job.contract_type,
        "category": job.category,
        "posted_at": job.posted_at,
        "url": job.url,
        "freshness_status": job.freshness_status
    }


@router.post("/discover")
def discover_jobs(
    keyword: str = Query(..., min_length=2),
    location: str = "",
    db: Session = Depends(get_db)
):
    try:
        result = search_adzuna_jobs(
            keyword=keyword,
            location=location,
            results_per_page=20
        )

        storage_result = save_jobs(db, result["jobs"])

        return {
            "message": "Job discovery completed.",
            "provider": "Adzuna",
            "fetched": result["results_returned"],
            "fresh": result["fresh_jobs"],
            "stale": result["stale_jobs"],
            "unknown": result["unknown_freshness_jobs"],
            "storage": storage_result
        }

    except Exception as error:
        raise HTTPException(
            status_code=502,
            detail=f"Job discovery failed: {str(error)}"
        )


@router.get("")
def list_jobs(
    keyword: str = None,
    location: str = None,
    category: str = None,
    job_type: str = None,
    contract_type: str = None,
    preference_id: int = Query(default=None, ge=1),
    freshness: str = Query(
        default="fresh",
        pattern="^(fresh|stale|unknown|all)$"
    ),
    limit: int = Query(default=20, ge=1, le=100),
    page: int = Query(default=1, ge=1),
    db: Session = Depends(get_db)
):
    offset = (page - 1) * limit

    # Without a preference, retain normal filtering and pagination.
    if preference_id is None:
        jobs = get_stored_jobs(
            db=db,
            keyword=keyword,
            location=location,
            category=category,
            job_type=job_type,
            contract_type=contract_type,
            freshness=freshness,
            limit=limit,
            offset=offset
        )

        return {
            "page": page,
            "limit": limit,
            "returned": len(jobs),
            "jobs": [serialize_job(job) for job in jobs]
        }

    # Retrieve the selected career preference.
    preference = db.query(CareerPreference).filter(
        CareerPreference.id == preference_id
    ).first()

    if not preference:
        raise HTTPException(
            status_code=404,
            detail="Career preference profile not found."
        )

    # Fetch all filtered jobs before ranking and pagination.
    jobs = get_stored_jobs(
        db=db,
        keyword=keyword,
        location=location,
        category=category,
        job_type=job_type,
        contract_type=contract_type,
        freshness=freshness,
        limit=None,
        offset=0
    )

    ranked_jobs = rank_jobs(jobs, preference)

    # Apply pagination after ranking.
    paginated_results = ranked_jobs[offset:offset + limit]

    return {
        "page": page,
        "limit": limit,
        "returned": len(paginated_results),
        "preference_id": preference_id,
        "ranking": "preference_match",
        "jobs": [
            {
                **serialize_job(item["job"]),
                "match": item["match"]
            }
            for item in paginated_results
        ]
    }


@router.get("/{job_id}")
def get_job(job_id: int, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=404,
            detail="Job not found."
        )

    return serialize_job(job)
