from fastapi import APIRouter, HTTPException, Query

from app.services.ec2_discovery_service import discover_ec2_instances

router = APIRouter(
    prefix="/ec2",
    tags=["AWS EC2 Discovery"]
)


@router.get("/instances")
def get_ec2_instances(
    region: str = Query("us-east-1", description="AWS region to query")
):
    result = discover_ec2_instances(region)

    if not result["success"]:
        raise HTTPException(
            status_code=503,
            detail=result
        )

    return result