
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.cloud_account import CloudAccount
from app.models.user import User
from app.schemas.cloud_account import (
    CloudAccountCreate,
    CloudAccountResponse,
)


router = APIRouter(
    prefix="/cloud-accounts",
    tags=["Cloud Account Management"],
)


@router.post(
    "/",
    response_model=CloudAccountResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_cloud_account(
    data: CloudAccountCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing_account = (
        db.query(CloudAccount)
        .filter(
            CloudAccount.user_id == current_user.id,
            CloudAccount.provider == data.provider,
            CloudAccount.account_identifier == data.account_identifier,
        )
        .first()
    )

    if existing_account:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This cloud account is already registered.",
        )

    account = CloudAccount(
        user_id=current_user.id,
        provider=data.provider,
        display_name=data.display_name,
        account_identifier=data.account_identifier,
        role_arn=data.role_arn,
        default_region=data.default_region,
        connection_status="pending",
    )

    try:
        db.add(account)
        db.commit()
        db.refresh(account)
        return account

    except IntegrityError as error:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This cloud account is already registered.",
        ) from error


@router.get(
    "/",
    response_model=list[CloudAccountResponse],
)
def list_my_cloud_accounts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    accounts = (
        db.query(CloudAccount)
        .filter(CloudAccount.user_id == current_user.id)
        .order_by(CloudAccount.created_at.desc())
        .all()
    )

    return accounts


@router.delete(
    "/{account_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_cloud_account(
    account_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = (
        db.query(CloudAccount)
        .filter(
            CloudAccount.id == account_id,
            CloudAccount.user_id == current_user.id,
        )
        .first()
    )

    if account is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Cloud account not found.",
        )

    db.delete(account)
    db.commit()

    return None
