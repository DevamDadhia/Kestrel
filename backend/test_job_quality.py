
from datetime import datetime, timedelta, timezone

from backend.services.job_quality import (
    parse_posted_date,
    is_valid_job,
    check_job_freshness,
    deduplicate_jobs,
    process_jobs
)


def sample_job(external_id="123", posted_at=None):
    return {
        "external_id": external_id,
        "title": "Python Developer Intern",
        "company": "Example Technologies",
        "location": "Mumbai",
        "description": "Python and FastAPI development.",
        "posted_at": posted_at or datetime.now(
            timezone.utc
        ).isoformat(),
        "url": "https://example.com/jobs/123",
        "source": "Adzuna"
    }


def test_parse_posted_date():
    result = parse_posted_date(
        "2026-12-15T10:00:00Z"
    )
    assert result is not None


def test_invalid_job():
    job = sample_job()
    job["company"] = None

    assert is_valid_job(job) is False


def test_valid_job():
    assert is_valid_job(sample_job()) is True


def test_fresh_job():
    job = sample_job()

    assert check_job_freshness(job) == "fresh"


def test_stale_job():
    old_date = (
        datetime.now(timezone.utc) - timedelta(days=60)
    ).isoformat()

    job = sample_job(posted_at=old_date)

    assert check_job_freshness(job) == "stale"


def test_unknown_posting_date():
    job = sample_job(posted_at="invalid-date")

    assert check_job_freshness(job) == "unknown"


def test_deduplicate_jobs():
    jobs = [
        sample_job("123"),
        sample_job("123"),
        sample_job("456")
    ]

    result = deduplicate_jobs(jobs)

    assert len(result) == 2


def test_process_jobs():
    jobs = [
        sample_job("123"),
        sample_job("123"),
        sample_job("456")
    ]

    result = process_jobs(jobs)

    assert len(result) == 2
    assert all(
        job["freshness_status"] == "fresh"
        for job in result
    )


def test_future_posting_date():
    future_date = (
        datetime.now(timezone.utc) + timedelta(days=5)
    ).isoformat()

    job = sample_job(posted_at=future_date)

    assert check_job_freshness(job) == "unknown"
