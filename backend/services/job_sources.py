
import httpx


TIMEOUT = 20.0


def fetch_greenhouse_jobs(board_token: str):
    """Fetch published jobs from a Greenhouse company board."""

    url = f"https://boards-api.greenhouse.io/v1/boards/{board_token}/jobs"

    response = httpx.get(
        url,
        params={"content": "true"},
        timeout=TIMEOUT
    )
    response.raise_for_status()

    jobs = response.json().get("jobs", [])

    return [
        {
            "title": job.get("title"),
            "company": board_token,
            "location": (job.get("location") or {}).get("name"),
            "description": job.get("content"),
            "url": job.get("absolute_url"),
            "source": "Greenhouse"
        }
        for job in jobs
    ]


def fetch_lever_jobs(site_name: str):
    """Fetch published jobs from a Lever company board."""

    url = f"https://api.lever.co/v0/postings/{site_name}"

    response = httpx.get(
        url,
        params={"mode": "json"},
        timeout=TIMEOUT
    )
    response.raise_for_status()

    jobs = response.json()

    return [
        {
            "title": job.get("text"),
            "company": site_name,
            "location": (job.get("categories") or {}).get("location"),
            "description": job.get("descriptionPlain"),
            "url": job.get("hostedUrl"),
            "source": "Lever"
        }
        for job in jobs
    ]


def fetch_ashby_jobs(board_name: str):
    """Fetch published jobs from an Ashby company board."""

    url = f"https://api.ashbyhq.com/posting-api/job-board/{board_name}"

    response = httpx.get(
        url,
        timeout=TIMEOUT
    )
    response.raise_for_status()

    jobs = response.json().get("jobs", [])

    return [
        {
            "title": job.get("title"),
            "company": board_name,
            "location": job.get("location"),
            "description": job.get("descriptionPlain"),
            "url": job.get("jobUrl"),
            "source": "Ashby"
        }
        for job in jobs
    ]
