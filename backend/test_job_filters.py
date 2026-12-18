
from datetime import datetime, timezone

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.database import Base
from backend.models.job import Job
from backend.services.job_storage import get_stored_jobs


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
    )

    TestingSession = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine
    )

    Base.metadata.create_all(bind=engine)
    session = TestingSession()

    sample_jobs = [
        Job(
            external_id="test-1",
            source="Test",
            title="Python Developer",
            company="Company A",
            location="Mumbai",
            description="Python and FastAPI development",
            category="IT",
            job_type="full_time",
            contract_type="permanent",
            freshness_status="fresh",
            url="https://example.com/1",
            posted_at=datetime.now(timezone.utc)
        ),
        Job(
            external_id="test-2",
            source="Test",
            title="AI Engineer Intern",
            company="Company B",
            location="Pune",
            description="Machine learning and Python",
            category="AI",
            job_type="part_time",
            contract_type="internship",
            freshness_status="fresh",
            url="https://example.com/2",
            posted_at=datetime.now(timezone.utc)
        ),
        Job(
            external_id="test-3",
            source="Test",
            title="Backend Developer",
            company="Company C",
            location="Mumbai",
            description="FastAPI and REST APIs",
            category="IT",
            job_type="full_time",
            contract_type="permanent",
            freshness_status="stale",
            url="https://example.com/3",
            posted_at=datetime.now(timezone.utc)
        )
    ]

    session.add_all(sample_jobs)
    session.commit()

    yield session

    session.close()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def test_keyword_filter(db):
    jobs = get_stored_jobs(db, keyword="Python", freshness="all")
    assert len(jobs) == 2


def test_location_filter(db):
    jobs = get_stored_jobs(db, location="Mumbai", freshness="all")
    assert len(jobs) == 2


def test_category_filter(db):
    jobs = get_stored_jobs(db, category="AI", freshness="all")
    assert len(jobs) == 1
    assert jobs[0].title == "AI Engineer Intern"


def test_job_type_filter(db):
    jobs = get_stored_jobs(db, job_type="part_time", freshness="all")
    assert len(jobs) == 1


def test_contract_type_filter(db):
    jobs = get_stored_jobs(db, contract_type="internship", freshness="all")
    assert len(jobs) == 1


def test_freshness_filter(db):
    jobs = get_stored_jobs(db, freshness="fresh")
    assert len(jobs) == 2


def test_include_all_freshness(db):
    jobs = get_stored_jobs(db, freshness="all")
    assert len(jobs) == 3


def test_pagination(db):
    jobs = get_stored_jobs(
        db,
        freshness="all",
        limit=1,
        offset=1
    )
    assert len(jobs) == 1
