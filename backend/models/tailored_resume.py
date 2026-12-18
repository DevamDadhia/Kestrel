
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    JSON,
    Boolean,
    ForeignKey
)

from backend.database import Base


class TailoredResume(Base):
    __tablename__ = "tailored_resumes"

    id = Column(Integer, primary_key=True, index=True)

    resume_id = Column(
        String,
        ForeignKey("resumes.resume_id"),
        nullable=False,
        index=True
    )

    job_description = Column(Text, nullable=False)

    tailored_content = Column(Text, nullable=False)

    audit_report = Column(JSON, nullable=False)

    evaluation_report = Column(JSON, nullable=True)

    revision_attempts = Column(Integer, default=0)

    review_status = Column(String, nullable=False)

    user_approved = Column(Boolean, default=False, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )
