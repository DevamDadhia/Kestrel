
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    Boolean
)

from backend.database import Base


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)

    job_id = Column(
        Integer,
        ForeignKey("jobs.id"),
        nullable=True,
        index=True
    )

    resume_id = Column(
        String,
        ForeignKey("resumes.resume_id"),
        nullable=True
    )

    tailored_resume_id = Column(
        Integer,
        ForeignKey("tailored_resumes.id"),
        nullable=True
    )

    company = Column(String, nullable=False)
    role = Column(String, nullable=False)
    job_url = Column(Text, nullable=True)

    application_method = Column(
        String,
        nullable=False,
        default="MANUAL"
    )

    status = Column(
        String,
        nullable=False,
        default="SAVED",
        index=True
    )

    # Human approval
    user_approved = Column(
        Boolean,
        default=False,
        nullable=False
    )

    approved_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    applied_at = Column(DateTime(timezone=True), nullable=True)

    notes = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False
    )
