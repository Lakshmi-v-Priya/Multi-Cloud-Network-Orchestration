
from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.dependencies import get_current_user
from app.models.user import User

from app.services.aws_pricing_service import (
    get_ec2_ondemand_prices,
    AWSPricingError,
)

from app.services.ec2_discovery_service import (
    get_available_aws_regions,
)


router = APIRouter(
    prefix="/aws-pricing",
    tags=["AWS Pricing"],
)


@router.get("/ec2")
def get_aws_ec2_pricing(
    instance_types: list[str] = Query(
        ...,
        description="EC2 instance types. Repeat the parameter for multiple types.",
    ),
    regions: list[str] = Query(
        ...,
        description="AWS regions. Repeat the parameter for multiple regions.",
    ),
    operating_system: str = Query(
        "Linux",
        description="Operating system: Linux or Windows.",
    ),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieve AWS EC2 On-Demand pricing across multiple
    instance types and AWS regions.

    This endpoint only reads pricing information.
    It does not create or modify AWS resources.
    """

    # Remove duplicates while preserving order.
    selected_instances = list(dict.fromkeys(instance_types))
    selected_regions = list(dict.fromkeys(regions))

    # Validate instance types.
    if not selected_instances or any(
        not item.strip() for item in selected_instances
    ):
        raise HTTPException(
            status_code=400,
            detail="At least one valid instance type is required.",
        )

    # Limit the request size.
    if len(selected_instances) > 20:
        raise HTTPException(
            status_code=400,
            detail="A maximum of 20 instance types is allowed.",
        )

    if not selected_regions or any(
        not region.strip() for region in selected_regions
    ):
        raise HTTPException(
            status_code=400,
            detail="At least one valid AWS region is required.",
        )

    if len(selected_regions) > 10:
        raise HTTPException(
            status_code=400,
            detail="A maximum of 10 AWS regions is allowed.",
        )

    if len(selected_instances) * len(selected_regions) > 50:
        raise HTTPException(
            status_code=400,
            detail="A maximum of 50 pricing combinations is allowed per request.",
        )

    # Validate the operating system.
    supported_operating_systems = {"Linux", "Windows"}

    if operating_system not in supported_operating_systems:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "Unsupported operating system.",
                "supported_values": sorted(
                    supported_operating_systems
                ),
            },
        )

    # Retrieve available AWS regions.
    available_result = get_available_aws_regions()

    if not available_result["success"]:
        raise HTTPException(
            status_code=503,
            detail=available_result,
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
            },
        )

    # Retrieve pricing from the existing pricing service.
    try:
        result = get_ec2_ondemand_prices(
            instance_types=selected_instances,
            regions=selected_regions,
            operating_system=operating_system,
        )

    except AWSPricingError as error:
        raise HTTPException(
            status_code=503,
            detail=str(error),
        ) from error

    # Return a service error if every pricing request failed.
    if not result["success"]:
        raise HTTPException(
            status_code=503,
            detail=result,
        )

    return result
