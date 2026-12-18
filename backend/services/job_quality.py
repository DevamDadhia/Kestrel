
from datetime import datetime, timezone
from urllib.parse import urlparse


def parse_posted_date(posted_at: str):
    """Safely parse the job posting date."""
    if not posted_at:
        return None

    try:
        parsed = datetime.fromisoformat(
            posted_at.replace("Z", "+00:00")
        )

        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=timezone.utc)

        return parsed

    except (ValueError, TypeError, AttributeError):
        return None


def is_valid_job(job: dict) -> bool:
    """Validate essential job listing fields."""

    required_fields = [
        "external_id",
        "title",
        "company",
        "url"
    ]

    for field in required_fields:
        if not job.get(field):
            return False

    try:
        parsed_url = urlparse(job["url"])

        return (
            parsed_url.scheme in ("http", "https")
            and bool(parsed_url.netloc)
        )

    except (ValueError, TypeError):
        return False


def check_job_freshness(
    job: dict,
    max_age_days: int = 30
) -> str:
    """
    Classify a job based on its posting date.

    Returns:
        fresh   : Posted within the configured freshness window.
        stale   : Older than the freshness window.
        unknown : Posting date is missing or invalid.
    """

    posted_date = parse_posted_date(
        job.get("posted_at")
    )

    if not posted_date:
        return "unknown"

    current_time = datetime.now(timezone.utc)
    age = current_time - posted_date

    if age.days < 0:
        return "unknown"

    if age.days > max_age_days:
        return "stale"

    return "fresh"


def deduplicate_jobs(jobs: list) -> list:
    """
    Remove duplicate listings using the Adzuna external ID.
    """

    unique_jobs = {}

    for job in jobs:
        external_id = job.get("external_id")

        if external_id and external_id not in unique_jobs:
            unique_jobs[external_id] = job

    return list(unique_jobs.values())


def process_jobs(
    jobs: list,
    max_age_days: int = 30
) -> list:
    """
    Validate, deduplicate and classify job listings.
    Does not permanently delete stale listings.
    """

    unique_jobs = deduplicate_jobs(jobs)

    processed_jobs = []

    for job in unique_jobs:

        if not is_valid_job(job):
            continue

        job_copy = job.copy()

        job_copy["freshness_status"] = check_job_freshness(
            job_copy,
            max_age_days
        )

        processed_jobs.append(job_copy)

    return processed_jobs
