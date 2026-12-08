
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.intent import Intent
from app.models.user import User

from app.services.deployment_service import (
    prepare_deployment_configuration,
)

from app.services.terraform_service import (
    generate_terraform_configuration,
)


router = APIRouter(
    prefix="/deployment",
    tags=["Deployment Preparation"],
)


# --------------------------------------------------
# 1. Prepare Deployment Configuration
# --------------------------------------------------

@router.get("/{intent_id}/prepare")
def prepare_deployment(
    intent_id: int,
    provider: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Prepare a deployment configuration for preview.

    All authenticated roles can access this endpoint.
    No cloud resources are created or modified.
    """

    # Retrieve saved intent.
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
        configuration = prepare_deployment_configuration(
            intent=intent,
            provider=provider,
        )

        return configuration

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Failed to prepare deployment configuration.",
        ) from error


# --------------------------------------------------
# 2. Generate Terraform Configuration Preview
# --------------------------------------------------

@router.get("/{intent_id}/terraform")
def generate_terraform(
    intent_id: int,
    provider: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generate Terraform configuration for preview.

    The generated code is returned in the API response.
    It is never written to main.tf or another project file.

    This endpoint does not execute Terraform commands
    or provision actual cloud resources.
    """

    # Retrieve saved intent.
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
        # Step 1: Prepare deployment configuration.
        deployment_configuration = (
            prepare_deployment_configuration(
                intent=intent,
                provider=provider,
            )
        )

        # Step 2: Generate Terraform code in memory.
        terraform_configuration = (
            generate_terraform_configuration(
                deployment_configuration
            )
        )

        # Step 3: Extract generated Terraform code.
        terraform_code = terraform_configuration.get(
            "terraform_code"
        )

        if not terraform_code or not terraform_code.strip():
            raise ValueError(
                "Generated Terraform code is empty."
            )

        # Step 4: Return the generated code as a preview.
        # No local files are created or overwritten.
        terraform_configuration["preview_only"] = True
        terraform_configuration["file_saved"] = False
        terraform_configuration["saved_to"] = None

        terraform_configuration["disclaimer"] = (
            "Terraform configuration generated for review only. "
            "No local project files were modified. "
            "No Terraform apply or destroy operation was executed. "
            "No cloud resources have been created or modified."
        )

        return terraform_configuration

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Failed to generate Terraform configuration preview.",
        ) from error
