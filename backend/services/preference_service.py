from datetime import datetime, timezone
from sqlalchemy.orm import Session

from backend.models.preference import CareerPreference
from backend.schemas.preference import (
    CareerPreferenceCreate,
    CareerPreferenceUpdate
)


def create_preference(db: Session, preference_data: CareerPreferenceCreate):
    preference = CareerPreference(
        **preference_data.model_dump(),
        created_at=datetime.now(timezone.utc)
    )

    try:
        db.add(preference)
        db.commit()
        db.refresh(preference)
        return preference
    except Exception:
        db.rollback()
        raise


def get_preference(db: Session, preference_id: int):
    return db.query(CareerPreference).filter(
        CareerPreference.id == preference_id
    ).first()


def get_all_preferences(db: Session):
    return db.query(CareerPreference).order_by(
        CareerPreference.id.desc()
    ).all()


def update_preference(db: Session, preference_id: int, preference_data: CareerPreferenceUpdate):
    preference = get_preference(db, preference_id)

    if not preference:
        return None

    for field, value in preference_data.model_dump().items():
        setattr(preference, field, value)

    db.commit()
    db.refresh(preference)
    return preference


def delete_preference(db: Session, preference_id: int):
    preference = get_preference(db, preference_id)

    if not preference:
        return False

    db.delete(preference)
    db.commit()
    return True