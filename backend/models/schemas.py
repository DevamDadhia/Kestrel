from pydantic import BaseModel
from datetime import datetime


class ResumeResponse(BaseModel):
    resume_id: str
    filename: str
    resume_type: str
    uploaded_at: datetime

    class Config:
        from_attributes = True