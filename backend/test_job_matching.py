
from types import SimpleNamespace

from backend.services.job_matching import (
    match_job,
    rank_jobs,
    calculate_salary_match,
)


def create_preference(**overrides):
    data = {
        "preferred_roles": ["AI Engineer Intern"],
        "domains": ["AI/ML"],
        "locations": ["Mumbai"],
        "work_modes": ["Remote"],
        "employment_types": ["Internship"],
        "experience_level": "Fresher",
        "min_salary": 0,
        "max_salary": 30000,
        "preferred_companies": [],
    }
    data.update(overrides)
    return SimpleNamespace(**data)


def create_job(job_id=1, **overrides):
    data = {
        "id": job_id,
        "title": "AI Engineer Intern",
        "company": "Tech Company",
        "location": "Mumbai, India",
        "category": "AI/ML",
        "job_type": "Internship",
        "salary_min": 10000,
        "salary_max": 25000,
    }
    data.update(overrides)
    return SimpleNamespace(**data)


def test_matching_job_gets_full_score():
    preference = create_preference()
    job = create_job()

    result = match_job(job, preference)

    assert result["job_id"] == 1
    assert result["match_score"] == 100
    assert "role" in result["matched_factors"]
    assert "domain" in result["matched_factors"]


def test_non_matching_role_is_detected():
    preference = create_preference()
    job = create_job(title="Graphic Designer")

    result = match_job(job, preference)

    assert "role" in result["unmatched_factors"]
    assert result["match_score"] < 100


def test_missing_information_is_neutral():
    preference = create_preference()
    job = create_job()
    del job.location

    result = match_job(job, preference)

    assert result["factors"]["location"]["status"] == "unknown"


def test_salary_overlap():
    job = create_job()
    preference = create_preference(
        min_salary=15000,
        max_salary=30000
    )

    result = calculate_salary_match(job, preference)

    assert result["status"] == "matched"


def test_salary_outside_preference():
    job = create_job(salary_min=40000, salary_max=50000)
    preference = create_preference(
        min_salary=0,
        max_salary=30000
    )

    result = calculate_salary_match(job, preference)

    assert result["status"] == "not_matched"


def test_jobs_are_ranked_highest_first():
    preference = create_preference()

    matching_job = create_job(job_id=1)
    non_matching_job = create_job(
        job_id=2,
        title="Graphic Designer",
        category="Design",
        location="Delhi",
    )

    results = rank_jobs(
        [non_matching_job, matching_job],
        preference
    )

    scores = [
        item["match"]["match_score"]
        for item in results
    ]

    assert scores == sorted(scores, reverse=True)
    assert results[0]["job"].id == 1
