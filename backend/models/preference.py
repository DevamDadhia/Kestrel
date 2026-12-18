
from datetime import datetime, timezone

from sqlalchemy import Column, Integer, String, JSON, Float, DateTime
from backend.database import Base


class CareerPreference(Base):
    __tablename__ = "career_preferences"

    id = Column(Integer, primary_key=True, index=True)

    profile_name = Column(
        String, nullable=False, default="My Career Profile"
    )

    domains = Column(JSON, nullable=False, default=list)
    preferred_roles = Column(JSON, nullable=False, default=list)
    locations = Column(JSON, nullable=False, default=list)
    work_modes = Column(JSON, nullable=False, default=list)
    employment_types = Column(JSON, nullable=False, default=list)

    experience_level = Column(String, nullable=True)
    min_salary = Column(Float, nullable=True)
    max_salary = Column(Float, nullable=True)

    preferred_companies = Column(JSON, nullable=False, default=list)

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc)
    )
