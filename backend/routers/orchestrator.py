
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.graph.orchestrator import run_kestrel


router = APIRouter(
    prefix="/orchestrator",
    tags=["Kestrel Orchestrator"]
)


class OrchestratorRequest(BaseModel):
    user_query: str = Field(
        ...,
        min_length=3,
        max_length=2000
    )

    resume_id: str | None = None
    job_id: int | None = Field(default=None, gt=0)
    application_id: int | None = Field(default=None, gt=0)


@router.post("/run")
def execute_workflow(request: OrchestratorRequest):
    try:
        return run_kestrel(
            user_query=request.user_query,
            resume_id=request.resume_id,
            job_id=request.job_id,
            application_id=request.application_id
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Workflow execution failed: {str(exc)}"
        )
