from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.services.browser_automation import (
    inspect_application_page,
    prepare_application
)


router = APIRouter(
    prefix="/automation",
    tags=["Application Automation"]
)


class InspectRequest(BaseModel):
    url: str = Field(min_length=8)


class PrepareRequest(BaseModel):
    url: str = Field(min_length=8)
    form_data: dict = {}
    resume_path: Optional[str] = None


@router.post("/inspect")
async def inspect_page(payload: InspectRequest):
    try:
        return await inspect_application_page(payload.url)

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@router.post("/prepare")
async def prepare_page(payload: PrepareRequest):
    try:
        return await prepare_application(
            url=payload.url,
            form_data=payload.form_data,
            resume_path=payload.resume_path
        )

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )