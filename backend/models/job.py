
from sqlalchemy import (
    Column,
    String,
    Text,
    Float,
    Boolean,
    DateTime,
    Integer,
    UniqueConstraint
)

from datetime import datetime, timezone

from backend.database import Base


class Job(Base):
    __tablename__ = "jobs"

    __table_args__ = (
        UniqueConstraint(
            "source",
            "external_id",
            name="uq_job_source_external_id"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    external_id = Column(String, nullable=False, index=True)
    source = Column(String, nullable=False)

    title = Column(String, nullable=False)
    company = Column(String, nullable=False)
    location = Column(String, nullable=True)

    description = Column(Text, nullable=True)

    salary_min = Column(Float, nullable=True)
    salary_max = Column(Float, nullable=True)
    salary_is_predicted = Column(Boolean, nullable=True)

    job_type = Column(String, nullable=True)
    contract_type = Column(String, nullable=True)
    category = Column(String, nullable=True)

    posted_at = Column(DateTime(timezone=True), nullable=True)

    url = Column(Text, nullable=False)

    freshness_status = Column(String, default="unknown")

    first_seen_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    last_seen_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )
