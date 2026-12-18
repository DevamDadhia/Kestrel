
import httpx

from backend.config import (
    ADZUNA_APP_ID,
    ADZUNA_APP_KEY,
    ADZUNA_COUNTRY
)

from backend.services.job_quality import process_jobs


BASE_URL = "https://api.adzuna.com/v1/api"


def search_adzuna_jobs(
    keyword: str,
    location: str = "",
    page: int = 1,
    results_per_page: int = 20,
    max_age_days: int = 30
):
    """
    Fetch jobs from Adzuna and process them
    through Kestrel's Job Quality Engine.
    """

    if not ADZUNA_APP_ID or not ADZUNA_APP_KEY:
        raise ValueError(
            "Adzuna API credentials are missing."
        )

    url = (
        f"{BASE_URL}/jobs/"
        f"{ADZUNA_COUNTRY}/search/{page}"
    )

    params = {
        "app_id": ADZUNA_APP_ID,
        "app_key": ADZUNA_APP_KEY,
        "what": keyword,
        "results_per_page": results_per_page,
        "content-type": "application/json"
    }

    if location:
        params["where"] = location

    response = httpx.get(
        url,
        params=params,
        timeout=30.0
    )

    response.raise_for_status()

    data = response.json()

    raw_jobs = []

    for item in data.get("results", []):

        company = item.get("company") or {}
        job_location = item.get("location") or {}
        category = item.get("category") or {}

        raw_jobs.append({
            "external_id": str(item.get("id", "")),
            "title": item.get("title"),
            "company": company.get("display_name"),
            "location": job_location.get("display_name"),
            "description": item.get("description"),
            "salary_min": item.get("salary_min"),
            "salary_max": item.get("salary_max"),
            "salary_is_predicted": item.get(
                "salary_is_predicted"
            ),
            "job_type": item.get("contract_time"),
            "contract_type": item.get("contract_type"),
            "category": category.get("label"),
            "posted_at": item.get("created"),
            "url": item.get("redirect_url"),
            "source": "Adzuna"
        })

    # Process listings locally. No additional API calls.
    processed_jobs = process_jobs(
        raw_jobs,
        max_age_days=max_age_days
    )

    fresh_count = sum(
        job["freshness_status"] == "fresh"
        for job in processed_jobs
    )

    stale_count = sum(
        job["freshness_status"] == "stale"
        for job in processed_jobs
    )

    unknown_count = sum(
        job["freshness_status"] == "unknown"
        for job in processed_jobs
    )

    return {
        "total_results": data.get("count", 0),
        "raw_results_returned": len(raw_jobs),
        "results_returned": len(processed_jobs),
        "fresh_jobs": fresh_count,
        "stale_jobs": stale_count,
        "unknown_freshness_jobs": unknown_count,
        "jobs": processed_jobs
    }
