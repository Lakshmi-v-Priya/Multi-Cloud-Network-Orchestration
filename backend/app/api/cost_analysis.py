
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.intent import Intent
from app.models.user import User
from app.services.cost_service import analyze_costs
from app.schemas.cost_analysis import CostAnalysisResponse


router = APIRouter(
    prefix="/cost-analysis",
    tags=["Cost Analysis"],
)


@router.get("/{intent_id}", response_model=CostAnalysisResponse)
def get_cost_analysis(
    intent_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    intent = db.query(Intent).filter(Intent.id == intent_id).first()

    if not intent:
        raise HTTPException(
            status_code=404,
            detail=f"Intent with ID {intent_id} not found",
        )

    cost_analysis = analyze_costs(intent)

    return cost_analysis
