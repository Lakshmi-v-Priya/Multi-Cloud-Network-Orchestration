
from datetime import datetime, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    Response,
    status,
)
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.core.security import (
    create_access_token,
    create_refresh_token,
    get_refresh_token_expiry,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from app.models.refresh_session import RefreshSession
from app.models.user import User
from app.schemas.user import (
    LoginRequest,
    RegisterRequest,
    MessageResponse,
    TokenResponse,
    UserResponse,
)


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


REFRESH_COOKIE_NAME = "multicloud_refresh_token"
REFRESH_COOKIE_PATH = "/api/v1/auth"


# ---------------------------------------------------------
# REFRESH COOKIE MANAGEMENT
# ---------------------------------------------------------

def set_refresh_cookie(
    response: Response,
    token: str,
) -> None:
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
        httponly=True,
        secure=settings.REFRESH_COOKIE_SECURE,
        samesite=settings.REFRESH_COOKIE_SAMESITE,
        path=REFRESH_COOKIE_PATH,
    )


def clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=REFRESH_COOKIE_NAME,
        path=REFRESH_COOKIE_PATH,
        httponly=True,
        secure=settings.REFRESH_COOKIE_SECURE,
        samesite=settings.REFRESH_COOKIE_SAMESITE,
    )


# ---------------------------------------------------------
# REFRESH SESSION CREATION
# ---------------------------------------------------------

def create_refresh_session(
    db: Session,
    user_id: int,
) -> str:
    token = create_refresh_token()

    session = RefreshSession(
        user_id=user_id,
        token_hash=hash_refresh_token(token),
        expires_at=get_refresh_token_expiry(),
    )

    db.add(session)

    return token


# ---------------------------------------------------------
# PUBLIC USER REGISTRATION
# ---------------------------------------------------------

@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(
    credentials: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    username = credentials.username.strip()
    email = credentials.email.strip().lower()

    # Check whether the username or email already exists.
    existing_user = (
        db.query(User)
        .filter(
            or_(
                func.lower(User.username) == username.lower(),
                func.lower(User.email) == email,
            )
        )
        .first()
    )

    if existing_user:
        if existing_user.username.lower() == username.lower():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This username is already registered.",
            )

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This email address is already registered.",
        )

    # Public registrations always receive the Viewer role.
    # Users cannot select their own role.
    user = User(
        username=username,
        email=email,
        hashed_password=hash_password(credentials.password),
        role="viewer",
        is_active=True,
    )

    try:
        db.add(user)

        # Save the user temporarily to obtain the database ID.
        db.flush()

        # Generate access and refresh tokens.
        access_token = create_access_token(str(user.id))

        refresh_token = create_refresh_session(
            db,
            user.id,
        )

        # Commit the user and refresh session together.
        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username or email is already registered.",
        )

    except Exception:
        db.rollback()
        raise

    # Set the refresh token as an HttpOnly cookie.
    set_refresh_cookie(
        response,
        refresh_token,
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=user,
    )


# ---------------------------------------------------------
# USERNAME / EMAIL AND PASSWORD LOGIN
# ---------------------------------------------------------

@router.post(
    "/login",
    response_model=TokenResponse,
)
def login(
    credentials: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    identifier = credentials.identifier.strip()

    # Find the account using username or email.
    user = (
        db.query(User)
        .filter(
            or_(
                func.lower(User.username) == identifier.lower(),
                func.lower(User.email) == identifier.lower(),
            )
        )
        .first()
    )

    invalid_credentials = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid username/email or password.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if user is None:
        raise invalid_credentials

    # Verify the Argon2 password hash.
    if not verify_password(
        credentials.password,
        user.hashed_password,
    ):
        raise invalid_credentials

    if not user.is_active:
        raise invalid_credentials

    # Generate application access token.
    access_token = create_access_token(str(user.id))

    # Create refresh session.
    refresh_token = create_refresh_session(
        db,
        user.id,
    )

    db.commit()

    # Set HttpOnly refresh cookie.
    set_refresh_cookie(
        response,
        refresh_token,
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=user,
    )


# ---------------------------------------------------------
# REFRESH ACCESS TOKEN
# ---------------------------------------------------------

@router.post(
    "/refresh",
    response_model=TokenResponse,
)
def refresh_access_token(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    token = request.cookies.get(
        REFRESH_COOKIE_NAME
    )

    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Refresh session is invalid or expired. Please log in again.",
    )

    if not token:
        raise unauthorized

    token_hash = hash_refresh_token(token)

    session = (
        db.query(RefreshSession)
        .filter(
            RefreshSession.token_hash == token_hash
        )
        .first()
    )

    now = datetime.now(timezone.utc)

    if session is None or session.revoked_at is not None:
        clear_refresh_cookie(response)
        raise unauthorized

    if session.expires_at <= now:
        session.revoked_at = now
        db.commit()

        clear_refresh_cookie(response)
        raise unauthorized

    user = (
        db.query(User)
        .filter(User.id == session.user_id)
        .first()
    )

    if user is None or not user.is_active:
        session.revoked_at = now
        db.commit()

        clear_refresh_cookie(response)
        raise unauthorized

    # Revoke the previous refresh session.
    session.revoked_at = now

    # Generate a new refresh token.
    new_refresh_token = create_refresh_session(
        db,
        user.id,
    )

    # Generate a new access token.
    new_access_token = create_access_token(
        str(user.id)
    )

    db.commit()

    # Replace the old refresh cookie.
    set_refresh_cookie(
        response,
        new_refresh_token,
    )

    return TokenResponse(
        access_token=new_access_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=user,
    )


# ---------------------------------------------------------
# GET CURRENT AUTHENTICATED USER
# ---------------------------------------------------------

@router.get(
    "/me",
    response_model=UserResponse,
)
def get_me(
    current_user: User = Depends(get_current_user),
):
    return current_user


# ---------------------------------------------------------
# LOGOUT AND REVOKE REFRESH SESSION
# ---------------------------------------------------------

@router.post(
    "/logout",
    response_model=MessageResponse,
)
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    token = request.cookies.get(
        REFRESH_COOKIE_NAME
    )

    if token:
        token_hash = hash_refresh_token(token)

        session = (
            db.query(RefreshSession)
            .filter(
                RefreshSession.token_hash == token_hash
            )
            .first()
        )

        if session is not None and session.revoked_at is None:
            session.revoked_at = datetime.now(timezone.utc)

            db.commit()

    clear_refresh_cookie(response)

    return MessageResponse(
        message="Logged out successfully."
    )
