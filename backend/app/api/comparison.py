
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.intent import Intent
from app.models.user import User
from app.services.comparison_service import compare_cloud_resources
from app.schemas.comparison import ComparisonResponse


router = APIRouter(
    prefix="/comparison",
    tags=["Multi-Cloud Comparison"],
)


@router.get("/{intent_id}", response_model=ComparisonResponse)
def get_cloud_comparison(
    intent_id: int,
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
            detail="Intent not found",
        )

    try:
        comparison_results = compare_cloud_resources(intent)

        if not comparison_results:
            raise HTTPException(
                status_code=503,
                detail="No cloud comparison results could be generated.",
            )

        return ComparisonResponse(
            intent_id=intent.id,
            workload=intent.workload,
            comparison_results=comparison_results,
        )

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate cloud comparison.",
        ) from error
