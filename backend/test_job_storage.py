
import pytest

from datetime import datetime, timedelta, timezone
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.database import Base
from backend.models.job import Job
from backend.services.job_storage import (
    save_jobs,
    get_stored_jobs
)


@pytest.fixture
def db_session(tmp_path):
    """Create an isolated temporary SQLite database."""

    database_path = tmp_path / "test_jobs.db"

    engine = create_engine(
        f"sqlite:///{database_path}",
        connect_args={"check_same_thread": False}
    )

    Base.metadata.create_all(bind=engine)

    TestingSession = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine
    )

    session = TestingSession()

    yield session

    session.close()
    engine.dispose()


def sample_job(
    external_id="101",
    title="Python Developer Intern",
    freshness="fresh"
):
    return {
        "external_id": external_id,
        "source": "Adzuna",
        "title": title,
        "company": "Tech Company",
        "location": "Mumbai",
        "description": "Python and FastAPI development.",
        "salary_min": 20000,
        "salary_max": 30000,
        "salary_is_predicted": False,
        "job_type": "full_time",
        "contract_type": "internship",
        "category": "IT Jobs",
        "posted_at": datetime.now(
            timezone.utc
        ).isoformat(),
        "url": f"https://example.com/jobs/{external_id}",
        "freshness_status": freshness
    }


def test_save_new_job(db_session):
    result = save_jobs(
        db_session,
        [sample_job()]
    )

    assert result["saved"] == 1
    assert result["updated"] == 0

    assert db_session.query(Job).count() == 1


def test_update_existing_job(db_session):
    save_jobs(
        db_session,
        [sample_job()]
    )

    updated_job = sample_job(
        title="Junior Python Developer"
    )

    result = save_jobs(
        db_session,
        [updated_job]
    )

    assert result["saved"] == 0
    assert result["updated"] == 1

    assert db_session.query(Job).count() == 1

    stored_job = db_session.query(Job).first()

    assert stored_job.title == "Junior Python Developer"


def test_retrieve_stored_jobs(db_session):
    save_jobs(
        db_session,
        [
            sample_job("101"),
            sample_job("102")
        ]
    )

    jobs = get_stored_jobs(
        db_session,
        keyword="Python",
        location="Mumbai"
    )

    assert len(jobs) == 2


def test_exclude_stale_jobs(db_session):
    save_jobs(
        db_session,
        [
            sample_job("101", freshness="fresh"),
            sample_job("102", freshness="stale")
        ]
    )

    fresh_jobs = get_stored_jobs(db_session)

    assert len(fresh_jobs) == 1
    assert fresh_jobs[0].freshness_status == "fresh"


def test_include_stale_jobs(db_session):
    save_jobs(
        db_session,
        [
            sample_job("101", freshness="fresh"),
            sample_job("102", freshness="stale")
        ]
    )

    all_jobs = get_stored_jobs(
        db_session,
        include_stale=True
    )

    assert len(all_jobs) == 2
