
from backend.services.job_sources import (
    fetch_greenhouse_jobs,
    fetch_lever_jobs,
    fetch_ashby_jobs
)

from backend.services.job_boards import (
    ASHBY_BOARDS,
    GREENHOUSE_BOARDS,
    LEVER_BOARDS
)


def fetch_all_jobs():

    all_jobs = []
    errors = []

    # Fetch Ashby jobs
    for board in ASHBY_BOARDS:
        try:
            jobs = fetch_ashby_jobs(board["board_name"])

            for job in jobs:
                job["company"] = board["company"]

            all_jobs.extend(jobs)

        except Exception as e:
            errors.append(
                f"Ashby - {board['company']}: {str(e)}"
            )

    # Fetch Greenhouse jobs
    for board in GREENHOUSE_BOARDS:
        try:
            jobs = fetch_greenhouse_jobs(board["board_token"])

            for job in jobs:
                job["company"] = board["company"]

            all_jobs.extend(jobs)

        except Exception as e:
            errors.append(
                f"Greenhouse - {board['company']}: {str(e)}"
            )

    # Fetch Lever jobs
    for board in LEVER_BOARDS:
        try:
            jobs = fetch_lever_jobs(board["site_name"])

            for job in jobs:
                job["company"] = board["company"]

            all_jobs.extend(jobs)

        except Exception as e:
            errors.append(
                f"Lever - {board['company']}: {str(e)}"
            )

    return {
        "total_jobs": len(all_jobs),
        "jobs": all_jobs,
        "errors": errors
    }
