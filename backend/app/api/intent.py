
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.intent import Intent
from app.models.digital_twin import DigitalTwin
from app.models.simulation_run import SimulationRun
from app.schemas.intent import (
    IntentRequest,
    IntentResponse,
    SavedIntentResponse,
)
from app.services.intent_service import validate_intent

router = APIRouter(
    prefix="/intents",
    tags=["Intents"],
)


@router.post("/validate", response_model=IntentResponse)
def validate_intent_endpoint(
    data: IntentRequest,
    db: Session = Depends(get_db),
):
    result = validate_intent(data)

    if not result.success:
        return result

    try:
        intent_record = Intent(**data.model_dump())

        db.add(intent_record)
        db.commit()
        db.refresh(intent_record)

        return result

    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Intent validation succeeded, but saving to database failed.",
        ) from error


@router.get("/", response_model=list[SavedIntentResponse])
def get_saved_intents(db: Session = Depends(get_db)):
    try:
        intents = (
            db.query(Intent)
            .order_by(Intent.id.desc())
            .all()
        )
        return intents

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve saved intents.",
        ) from error


@router.delete("/{intent_id}")
def delete_intent(
    intent_id: int,
    db: Session = Depends(get_db),
):
    intent = (
        db.query(Intent)
        .filter(Intent.id == intent_id)
        .first()
    )

    if intent is None:
        raise HTTPException(
            status_code=404,
            detail="Intent not found. It may have already been deleted.",
        )

    try:
        # Find all Digital Twins associated with this intent.
        twins = (
            db.query(DigitalTwin)
            .filter(DigitalTwin.intent_id == intent_id)
            .all()
        )

        twin_ids = [twin.id for twin in twins]

        # Delete simulation history before deleting its Digital Twins.
        if twin_ids:
            db.query(SimulationRun).filter(
                SimulationRun.digital_twin_id.in_(twin_ids)
            ).delete(synchronize_session=False)

            db.query(DigitalTwin).filter(
                DigitalTwin.id.in_(twin_ids)
            ).delete(synchronize_session=False)

        # Delete the original intent last.
        db.delete(intent)
        db.commit()

        return {
            "success": True,
            "message": "Intent and its associated Digital Twins and simulation records were deleted successfully.",
            "deleted_intent_id": intent_id,
            "deleted_digital_twins": len(twin_ids),
        }

    except Exception as error:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to delete the intent and its associated records.",
        ) from error
