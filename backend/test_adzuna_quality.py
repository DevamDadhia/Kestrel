
from unittest.mock import patch, Mock
from datetime import datetime, timezone

from backend.services.adzuna_client import search_adzuna_jobs


def test_adzuna_quality_integration():

    mock_response = Mock()

    mock_response.json.return_value = {
        "count": 2,
        "results": [
            {
                "id": 101,
                "title": "Python Developer Intern",
                "company": {"display_name": "Tech Company"},
                "location": {"display_name": "Mumbai"},
                "description": "Python development.",
                "salary_min": 20000,
                "salary_max": 30000,
                "salary_is_predicted": False,
                "contract_time": "full_time",
                "contract_type": "internship",
                "category": {"label": "IT Jobs"},
                "created": datetime.now(
                    timezone.utc
                ).isoformat(),
                "redirect_url": "https://example.com/job/101"
            },
            {
                "id": 102,
                "title": "Old Python Developer",
                "company": {"display_name": "Old Company"},
                "location": {"display_name": "Mumbai"},
                "description": "Old listing.",
                "salary_min": 0,
                "salary_max": 0,
                "salary_is_predicted": False,
                "contract_time": "full_time",
                "contract_type": "permanent",
                "category": {"label": "IT Jobs"},
                "created": "2022-01-01T10:00:00Z",
                "redirect_url": "https://example.com/job/102"
            }
        ]
    }

    mock_response.raise_for_status.return_value = None

    with patch(
        "backend.services.adzuna_client.httpx.get",
        return_value=mock_response
    ) as mock_get:

        result = search_adzuna_jobs(
            keyword="Python Developer",
            location="Mumbai"
        )

    mock_get.assert_called_once()

    assert result["raw_results_returned"] == 2
    assert result["results_returned"] == 2
    assert result["fresh_jobs"] == 1
    assert result["stale_jobs"] == 1
    assert result["unknown_freshness_jobs"] == 0

    assert result["jobs"][0]["freshness_status"] == "fresh"
    assert result["jobs"][1]["freshness_status"] == "stale"
