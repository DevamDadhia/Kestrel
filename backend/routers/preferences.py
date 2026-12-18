
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.database import SessionLocal
from backend.schemas.preference import (
    CareerPreferenceCreate,
    CareerPreferenceUpdate,
    CareerPreferenceResponse
)
from backend.services.preference_service import (
    create_preference,
    get_preference,
    get_all_preferences,
    update_preference,
    delete_preference
)

router = APIRouter(
    prefix="/preferences",
    tags=["Career Preferences"]
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("", response_model=CareerPreferenceResponse)
def create_career_preference(
    preference_data: CareerPreferenceCreate,
    db: Session = Depends(get_db)
):
    if (
        preference_data.min_salary is not None
        and preference_data.max_salary is not None
        and preference_data.min_salary > preference_data.max_salary
    ):
        raise HTTPException(
            status_code=422,
            detail="Minimum salary cannot exceed maximum salary."
        )

    return create_preference(db, preference_data)


@router.get("", response_model=list[CareerPreferenceResponse])
def list_career_preferences(
    db: Session = Depends(get_db)
):
    return get_all_preferences(db)


@router.get("/{preference_id}", response_model=CareerPreferenceResponse)
def retrieve_career_preference(
    preference_id: int,
    db: Session = Depends(get_db)
):
    preference = get_preference(db, preference_id)

    if not preference:
        raise HTTPException(
            status_code=404,
            detail="Career preference profile not found."
        )

    return preference


@router.put("/{preference_id}", response_model=CareerPreferenceResponse)
def edit_career_preference(
    preference_id: int,
    preference_data: CareerPreferenceUpdate,
    db: Session = Depends(get_db)
):
    if (
        preference_data.min_salary is not None
        and preference_data.max_salary is not None
        and preference_data.min_salary > preference_data.max_salary
    ):
        raise HTTPException(
            status_code=422,
            detail="Minimum salary cannot exceed maximum salary."
        )

    preference = update_preference(
        db,
        preference_id,
        preference_data
    )

    if not preference:
        raise HTTPException(
            status_code=404,
            detail="Career preference profile not found."
        )

    return preference


@router.delete("/{preference_id}")
def remove_career_preference(
    preference_id: int,
    db: Session = Depends(get_db)
):
    deleted = delete_preference(db, preference_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Career preference profile not found."
        )

    return {
        "message": "Career preference profile deleted successfully."
    }
