
from backend.services.adzuna_client import search_adzuna_jobs


if __name__ == "__main__":
    result = search_adzuna_jobs(
        keyword="Python Developer",
        location="Mumbai",
        page=1
    )

    print("\n========== ADZUNA RESULTS ==========")
    print("Total matching jobs:", result["total_results"])
    print("Jobs received:", result["results_returned"])

    for index, job in enumerate(result["jobs"], start=1):
        print(f"\n--- Job {index} ---")
        print("Title:", job["title"])
        print("Company:", job["company"])
        print("Location:", job["location"])
        print("Salary:", job["salary_min"], "-", job["salary_max"])
        print("Job Type:", job["job_type"])
        print("Posted:", job["posted_at"])
        print("Apply:", job["url"])
