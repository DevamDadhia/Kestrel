
from typing import Any


WEIGHTS = {
    "role": 30,
    "domain": 20,
    "location": 15,
    "work_mode": 10,
    "employment_type": 10,
    "experience": 5,
    "salary": 5,
    "company": 5,
}


def normalize(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip().lower()


def contains_match(job_value: Any, preferred_values: list[str]) -> bool:
    if not job_value or not preferred_values:
        return False

    normalized_job = normalize(job_value)

    return any(
        normalize(preference) in normalized_job
        or normalized_job in normalize(preference)
        for preference in preferred_values
        if preference
    )


def evaluate_match(
    job_value: Any,
    preferred_values: list[str],
    weight: int,
    factor_name: str,
) -> dict:
    if not preferred_values or not job_value:
        return {
            "score": 0,
            "max_score": 0,
            "status": "unknown",
            "reason": f"{factor_name} information unavailable or not specified."
        }

    matched = contains_match(job_value, preferred_values)

    return {
        "score": weight if matched else 0,
        "max_score": weight,
        "status": "matched" if matched else "not_matched",
        "reason": (
            f"{factor_name} matches your preferences."
            if matched
            else f"{factor_name} does not match your preferences."
        )
    }


def calculate_salary_match(job: Any, preference: Any) -> dict:
    min_salary = getattr(job, "salary_min", None)
    max_salary = getattr(job, "salary_max", None)

    preferred_min = getattr(preference, "min_salary", None)
    preferred_max = getattr(preference, "max_salary", None)

    if min_salary is None and max_salary is None:
        return {
            "score": 0,
            "max_score": 0,
            "status": "unknown",
            "reason": "Job salary information unavailable."
        }

    if preferred_min is None and preferred_max is None:
        return {
            "score": 0,
            "max_score": 0,
            "status": "unknown",
            "reason": "No salary preference specified."
        }

    job_min = min_salary if min_salary is not None else max_salary
    job_max = max_salary if max_salary is not None else min_salary

    matches = True

    if preferred_min is not None and job_max < preferred_min:
        matches = False

    if preferred_max is not None and job_min > preferred_max:
        matches = False

    return {
        "score": WEIGHTS["salary"] if matches else 0,
        "max_score": WEIGHTS["salary"],
        "status": "matched" if matches else "not_matched",
        "reason": (
            "Job salary overlaps your preferred range."
            if matches
            else "Job salary falls outside your preferred range."
        )
    }


def match_job(job: Any, preference: Any) -> dict:
    factors = {
        "role": evaluate_match(
            getattr(job, "title", None),
            getattr(preference, "preferred_roles", []),
            WEIGHTS["role"],
            "Role"
        ),
        "domain": evaluate_match(
            getattr(job, "category", None),
            getattr(preference, "domains", []),
            WEIGHTS["domain"],
            "Domain"
        ),
        "location": evaluate_match(
            getattr(job, "location", None),
            getattr(preference, "locations", []),
            WEIGHTS["location"],
            "Location"
        ),
        "work_mode": evaluate_match(
            getattr(job, "work_mode", None),
            getattr(preference, "work_modes", []),
            WEIGHTS["work_mode"],
            "Work mode"
        ),
        "employment_type": evaluate_match(
            getattr(job, "contract_time", None)
            or getattr(job, "job_type", None)
            or getattr(job, "contract_type", None),
            getattr(preference, "employment_types", []),
            WEIGHTS["employment_type"],
            "Employment type"
        ),
        "experience": evaluate_match(
            getattr(job, "experience_level", None),
            [preference.experience_level]
            if getattr(preference, "experience_level", None)
            else [],
            WEIGHTS["experience"],
            "Experience level"
        ),
        "company": evaluate_match(
            getattr(job, "company", None),
            getattr(preference, "preferred_companies", []),
            WEIGHTS["company"],
            "Company"
        ),
        "salary": calculate_salary_match(job, preference)
    }

    earned_score = sum(factor["score"] for factor in factors.values())
    available_weight = sum(
        factor["max_score"] for factor in factors.values()
    )

    final_score = (
        round((earned_score / available_weight) * 100, 2)
        if available_weight > 0
        else 0
    )

    matched_factors = [
        name for name, factor in factors.items()
        if factor["status"] == "matched"
    ]

    unmatched_factors = [
        name for name, factor in factors.items()
        if factor["status"] == "not_matched"
    ]

    return {
        "job_id": getattr(job, "id", None),
        "match_score": final_score,
        "matched_factors": matched_factors,
        "unmatched_factors": unmatched_factors,
        "factors": factors
    }


def rank_jobs(jobs: list, preference: Any) -> list:
    results = [
        {
            "job": job,
            "match": match_job(job, preference)
        }
        for job in jobs
    ]

    return sorted(
        results,
        key=lambda item: item["match"]["match_score"],
        reverse=True
    )
