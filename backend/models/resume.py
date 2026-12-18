from sqlalchemy import Column, String, DateTime, Text
from datetime import datetime
import uuid

from backend.database import Base


class Resume(Base):

    __tablename__ = "resumes"

    resume_id = Column(
        String,
        primary_key=True,
        default=lambda: str(uuid.uuid4())
    )

    filename = Column(String, nullable=False)

    resume_type = Column(String, nullable=False)

    file_path = Column(String, nullable=False)

    extracted_text = Column(Text, nullable=True)

    uploaded_at = Column(
        DateTime,
        default=datetime.utcnow
    )