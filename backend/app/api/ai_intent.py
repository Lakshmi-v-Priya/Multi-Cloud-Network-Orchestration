
from fastapi import APIRouter, Depends, HTTPException

from app.core.dependencies import require_roles
from app.models.user import User
from app.schemas.ai_intent import AIIntentRequest, AIIntentResponse
from app.services.ai_intent_service import extract_intent


router = APIRouter(
    prefix="/intents",
    tags=["AI Intent Understanding"],
)


@router.post(
    "/understand",
    response_model=AIIntentResponse,
)
def understand_intent(
    data: AIIntentRequest,
    current_user: User = Depends(
        require_roles("admin", "developer")
    ),
):
    """
    Convert a natural-language description into a structured intent.
    Only Admin and Developer users can use this endpoint.
    """

    try:
        result = extract_intent(data.description)
        return result

    except RuntimeError as error:
        raise HTTPException(
            status_code=502,
            detail=str(error),
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=(
                "An unexpected error occurred while "
                "understanding the intent."
            ),
        ) from error
