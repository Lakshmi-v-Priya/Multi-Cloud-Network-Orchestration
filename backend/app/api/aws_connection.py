from fastapi import APIRouter, HTTPException
from app.services.aws_connection_service import verify_aws_connection

router = APIRouter(
    prefix="/aws",
    tags=["AWS Cloud Connection"]
)


@router.get("/connection")
def aws_connection_status():
    result = verify_aws_connection()

    if not result["success"]:
        raise HTTPException(
            status_code=503,
            detail=result
        )

    return result