
from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.dependencies import get_current_user
from app.models.user import User

from app.services.ec2_discovery_service import (
    discover_ec2_instances,
    get_available_aws_regions,
    discover_ec2_instances_multi_region,
)


router = APIRouter(
    prefix="/ec2",
    tags=["AWS EC2 Discovery"]
)


@router.get("/regions")
def get_aws_regions(
    current_user: User = Depends(get_current_user),
):
    """Retrieve available AWS regions."""

    result = get_available_aws_regions()

    if not result["success"]:
        raise HTTPException(
            status_code=503,
            detail=result
        )

    return result


@router.get("/instances/multi")
def get_multi_region_ec2_instances(
    regions: list[str] = Query(
        ...,
        description="AWS regions to query. Repeat the parameter for multiple regions."
    ),
    current_user: User = Depends(get_current_user),
):
    """Discover EC2 instances across selected AWS regions."""

    # Remove duplicates while preserving order.
    selected_regions = list(dict.fromkeys(regions))

    # Limit the number of regions in one request.
    if len(selected_regions) > 20:
        raise HTTPException(
            status_code=400,
            detail="You can query a maximum of 10 regions per request."
        )

    # Validate region names against AWS regions.
    available_result = get_available_aws_regions()

    if not available_result["success"]:
        raise HTTPException(
            status_code=503,
            detail=available_result
        )

    available_region_names = {
        region["region_name"]
        for region in available_result["regions"]
    }

    invalid_regions = [
        region
        for region in selected_regions
        if region not in available_region_names
    ]

    if invalid_regions:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "Invalid or unavailable AWS regions.",
                "invalid_regions": invalid_regions,
            }
        )

    result = discover_ec2_instances_multi_region(selected_regions)

    # If all regional requests failed, return a service error.
    if not result["successful_regions"]:
        raise HTTPException(
            status_code=503,
            detail=result
        )

    return result


@router.get("/instances")
def get_ec2_instances(
    region: str = Query(
        "us-east-1",
        description="AWS region to query"
    ),
    current_user: User = Depends(get_current_user),
):
    """Discover EC2 instances in a single region."""

    result = discover_ec2_instances(region)

    if not result["success"]:
        raise HTTPException(
            status_code=503,
            detail=result
        )

    return result
