
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_roles
from app.core.security import hash_password

from app.models.user import User

from app.schemas.user import (
    CreateUserRequest,
    MessageResponse,
    UpdateUserRoleRequest,
    UpdateUserStatusRequest,
    UserResponse,
)


router = APIRouter(
    prefix="/users",
    tags=["User Management"],
)


def ensure_active_admin_remains(
    db: Session,
    target_user: User,
    new_role: str | None = None,
    new_status: bool | None = None,
):
    """
    Prevent removal of the last active administrator.
    """

    removing_admin = (
        target_user.role == "admin"
        and target_user.is_active
        and (
            new_role is not None and new_role != "admin"
            or new_status is False
        )
    )

    if not removing_admin:
        return

    active_admin_count = (
        db.query(User)
        .filter(
            User.role == "admin",
            User.is_active.is_(True),
        )
        .count()
    )

    if active_admin_count <= 1:
        raise HTTPException(
            status_code=400,
            detail="The last active administrator cannot be removed.",
        )


# --------------------------------------------------
# 1. List Users
# --------------------------------------------------

@router.get("/", response_model=list[UserResponse])
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    return (
        db.query(User)
        .order_by(User.id.asc())
        .all()
    )


# --------------------------------------------------
# 2. Create User
# --------------------------------------------------

@router.post(
    "/",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_user(
    data: CreateUserRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    existing_user = (
        db.query(User)
        .filter(
            (User.username == data.username)
            | (User.email == data.email)
        )
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Username or email already exists.",
        )

    user = User(
        username=data.username,
        email=data.email,
        hashed_password=hash_password(data.password),
        role=data.role,
        is_active=True,
    )

    try:
        db.add(user)
        db.commit()
        db.refresh(user)

        return user

    except IntegrityError as error:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Username or email already exists.",
        ) from error


# --------------------------------------------------
# 3. Update User Role
# --------------------------------------------------

@router.patch(
    "/{user_id}/role",
    response_model=UserResponse,
)
def update_user_role(
    user_id: int,
    data: UpdateUserRoleRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    target_user = (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )

    if target_user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    if target_user.id == current_user.id:
        raise HTTPException(
            status_code=400,
            detail="You cannot change your own administrator role.",
        )

    ensure_active_admin_remains(
        db,
        target_user,
        new_role=data.role,
    )

    target_user.role = data.role

    db.commit()
    db.refresh(target_user)

    return target_user


# --------------------------------------------------
# 4. Update User Status
# --------------------------------------------------

@router.patch(
    "/{user_id}/status",
    response_model=UserResponse,
)
def update_user_status(
    user_id: int,
    data: UpdateUserStatusRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    target_user = (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )

    if target_user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    if target_user.id == current_user.id:
        raise HTTPException(
            status_code=400,
            detail="You cannot change your own account status.",
        )

    ensure_active_admin_remains(
        db,
        target_user,
        new_status=data.is_active,
    )

    target_user.is_active = data.is_active

    db.commit()
    db.refresh(target_user)

    return target_user
