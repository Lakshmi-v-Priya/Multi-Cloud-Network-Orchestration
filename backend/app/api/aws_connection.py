
from fastapi import APIRouter, Depends, HTTPException

from app.core.dependencies import get_current_user
from app.models.user import User
from app.services.aws_connection_service import verify_aws_connection


router = APIRouter(
    prefix="/aws",
    tags=["AWS Cloud Connection"]
)


@router.get("/connection")
def aws_connection_status(
    current_user: User = Depends(get_current_user),
):
    """
    Check AWS connection status.
    All authenticated users can access this endpoint.
    """

    result = verify_aws_connection()

    if not result["success"]:
        raise HTTPException(
            status_code=503,
            detail=result
        )

    return result
