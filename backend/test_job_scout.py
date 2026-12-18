
from backend.services.job_scout import fetch_all_jobs

result = fetch_all_jobs()

print("\n========== KESTREL JOB SCOUT ==========\n")

print("Total jobs fetched:", result["total_jobs"])

for i, job in enumerate(result["jobs"][:10], 1):
    print(f"\nJob {i}")
    print("Title:", job["title"])
    print("Company:", job["company"])
    print("Location:", job["location"])
    print("Source:", job["source"])
    print("URL:", job["url"])

if result["errors"]:
    print("\n========== API ERRORS ==========")
    for error in result["errors"]:
        print(error)
