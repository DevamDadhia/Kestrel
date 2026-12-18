
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime

class CareerPreferenceCreate(BaseModel):
    profile_name: str = "My Career Profile"

    domains: list[str] = Field(default_factory=list)
    preferred_roles: list[str] = Field(default_factory=list)

    locations: list[str] = Field(default_factory=list)
    work_modes: list[str] = Field(default_factory=list)

    employment_types: list[str] = Field(default_factory=list)
    experience_level: str | None = None

    min_salary: float | None = Field(default=None, ge=0)
    max_salary: float | None = Field(default=None, ge=0)

    preferred_companies: list[str] = Field(default_factory=list)


class CareerPreferenceUpdate(CareerPreferenceCreate):
    pass


class CareerPreferenceResponse(CareerPreferenceCreate):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
