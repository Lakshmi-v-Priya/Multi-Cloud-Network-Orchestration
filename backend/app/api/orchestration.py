
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.intent import Intent
from app.models.user import User
from app.services.orchestration_service import (
    generate_orchestration_plan,
)


router = APIRouter(
    prefix="/orchestration",
    tags=["Orchestration"],
)


@router.get("/{intent_id}/plan")
def get_orchestration_plan(
    intent_id: int,
    provider: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    intent = (
        db.query(Intent)
        .filter(Intent.id == intent_id)
        .first()
    )

    if not intent:
        raise HTTPException(
            status_code=404,
            detail="Intent not found.",
        )

    try:
        plan = generate_orchestration_plan(
            intent=intent,
            provider=provider,
        )

        return plan

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Failed to generate orchestration plan.",
        ) from error
