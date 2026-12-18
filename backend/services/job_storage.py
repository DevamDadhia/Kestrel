
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import or_

from backend.models.job import Job
from backend.services.job_quality import parse_posted_date


def save_jobs(db: Session, jobs: list) -> dict:
    saved_count = 0
    updated_count = 0
    skipped_count = 0
    current_time = datetime.now(timezone.utc)

    for job_data in jobs:
        external_id = job_data.get("external_id")
        source = job_data.get("source", "Adzuna")

        if not external_id:
            skipped_count += 1
            continue

        existing_job = db.query(Job).filter(
            Job.source == source,
            Job.external_id == external_id
        ).first()

        posted_at = parse_posted_date(
            job_data.get("posted_at")
        )

        if existing_job:
            existing_job.title = job_data.get("title")
            existing_job.company = job_data.get("company")
            existing_job.location = job_data.get("location")
            existing_job.description = job_data.get("description")
            existing_job.salary_min = job_data.get("salary_min")
            existing_job.salary_max = job_data.get("salary_max")
            existing_job.salary_is_predicted = job_data.get(
                "salary_is_predicted"
            )
            existing_job.job_type = job_data.get("job_type")
            existing_job.contract_type = job_data.get("contract_type")
            existing_job.category = job_data.get("category")
            existing_job.posted_at = posted_at
            existing_job.url = job_data.get("url")
            existing_job.freshness_status = job_data.get(
                "freshness_status", "unknown"
            )
            existing_job.last_seen_at = current_time

            updated_count += 1

        else:
            new_job = Job(
                external_id=external_id,
                source=source,
                title=job_data.get("title"),
                company=job_data.get("company"),
                location=job_data.get("location"),
                description=job_data.get("description"),
                salary_min=job_data.get("salary_min"),
                salary_max=job_data.get("salary_max"),
                salary_is_predicted=job_data.get(
                    "salary_is_predicted"
                ),
                job_type=job_data.get("job_type"),
                contract_type=job_data.get("contract_type"),
                category=job_data.get("category"),
                posted_at=posted_at,
                url=job_data.get("url"),
                freshness_status=job_data.get(
                    "freshness_status", "unknown"
                ),
                last_seen_at=current_time
            )

            db.add(new_job)
            saved_count += 1

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise

    return {
        "saved": saved_count,
        "updated": updated_count,
        "skipped": skipped_count,
        "total_processed": len(jobs)
    }


def get_stored_jobs(
    db: Session,
    keyword: str = None,
    location: str = None,
    category: str = None,
    job_type: str = None,
    contract_type: str = None,
    freshness: str = "fresh",
    limit: int | None = 20,
    offset: int = 0
) -> list:

    query = db.query(Job)

    if keyword:
        search_term = f"%{keyword}%"
        query = query.filter(
            or_(
                Job.title.ilike(search_term),
                Job.company.ilike(search_term),
                Job.description.ilike(search_term)
            )
        )

    if location:
        query = query.filter(
            Job.location.ilike(f"%{location}%")
        )

    if category:
        query = query.filter(
            Job.category.ilike(f"%{category}%")
        )

    if job_type:
        query = query.filter(
            Job.job_type.ilike(f"%{job_type}%")
        )

    if contract_type:
        query = query.filter(
            Job.contract_type.ilike(f"%{contract_type}%")
        )

    if freshness and freshness != "all":
        query = query.filter(
            Job.freshness_status == freshness
        )

    query = query.order_by(Job.posted_at.desc()).offset(offset)

    if limit is not None:
      query = query.limit(limit)

    return query.all()
