
from datetime import datetime, timezone
import re
import secrets

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    Response,
    status,
)
from google.auth.exceptions import GoogleAuthError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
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
from app.models.google_identity import GoogleIdentity
from app.models.refresh_session import RefreshSession
from app.models.user import User
from app.schemas.user import (
    GoogleLoginRequest,
    LoginRequest,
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
# GOOGLE USERNAME GENERATION
# ---------------------------------------------------------

def create_google_username(
    db: Session,
    email: str,
) -> str:
    """Generate a unique username from a verified Google email."""

    local_part = email.split("@", 1)[0].lower()

    base = re.sub(
        r"[^a-z0-9_.-]",
        "_",
        local_part,
    ).strip("._-")

    if len(base) < 3:
        base = "google_user"

    base = base[:40]

    while True:
        username = f"{base}_{secrets.token_hex(4)}"

        existing = (
            db.query(User)
            .filter(User.username == username)
            .first()
        )

        if existing is None:
            return username


# ---------------------------------------------------------
# NORMAL USERNAME / PASSWORD LOGIN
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

    user = (
        db.query(User)
        .filter(
            or_(
                User.username == identifier,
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

    if not verify_password(
        credentials.password,
        user.hashed_password,
    ):
        raise invalid_credentials

    if not user.is_active:
        raise invalid_credentials

    access_token = create_access_token(str(user.id))

    refresh_token = create_refresh_session(
        db,
        user.id,
    )

    db.commit()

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
# GOOGLE LOGIN / AUTOMATIC REGISTRATION
# ---------------------------------------------------------

@router.post(
    "/google",
    response_model=TokenResponse,
)
def google_login(
    credentials: GoogleLoginRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google authentication is not configured.",
        )

    # Verify Google's signed ID token.
    try:
        google_data = google_id_token.verify_oauth2_token(
            credentials.credential,
            google_requests.Request(),
            settings.GOOGLE_CLIENT_ID,
        )

    except (ValueError, GoogleAuthError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google authentication credential.",
        )

    # Extract verified Google identity information.
    google_user_id = google_data.get("sub")

    email = (
        google_data.get("email", "")
        .strip()
        .lower()
    )

    email_verified = google_data.get("email_verified")

    if (
        not google_user_id
        or not email
        or email_verified is not True
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google account must have a verified email address.",
        )

    # -----------------------------------------------------
    # CHECK WHETHER GOOGLE ACCOUNT IS ALREADY LINKED
    # -----------------------------------------------------

    identity = (
        db.query(GoogleIdentity)
        .filter(
            GoogleIdentity.provider == "google",
            GoogleIdentity.provider_user_id == google_user_id,
        )
        .first()
    )

    if identity is not None:

        user = (
            db.query(User)
            .filter(User.id == identity.user_id)
            .first()
        )

        if user is None or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This account is inactive or unavailable.",
            )

    else:

        # -------------------------------------------------
        # CHECK FOR AN EXISTING ACCOUNT WITH SAME EMAIL
        # -------------------------------------------------

        user = (
            db.query(User)
            .filter(
                func.lower(User.email) == email
            )
            .first()
        )

        if user is not None:

            if not user.is_active:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="This account is inactive.",
                )

            # Preserve the existing user's role and account.

        else:

            # ---------------------------------------------
            # REGISTER A NEW GOOGLE USER AS VIEWER
            # ---------------------------------------------

            random_password = secrets.token_urlsafe(48)

            user = User(
                username=create_google_username(db, email),
                email=email,
                hashed_password=hash_password(random_password),
                role="viewer",
                is_active=True,
            )

            db.add(user)
            db.flush()

        # -------------------------------------------------
        # LINK GOOGLE ACCOUNT TO APPLICATION USER
        # -------------------------------------------------

        identity = GoogleIdentity(
            user_id=user.id,
            provider="google",
            provider_user_id=google_user_id,
        )

        db.add(identity)

        try:
            db.flush()

        except IntegrityError:
            db.rollback()

            # A concurrent request may have linked this
            # Google identity first. Check the database again.

            identity = (
                db.query(GoogleIdentity)
                .filter(
                    GoogleIdentity.provider == "google",
                    GoogleIdentity.provider_user_id == google_user_id,
                )
                .first()
            )

            if identity is None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Unable to link Google account. Please retry.",
                )

            user = (
                db.query(User)
                .filter(User.id == identity.user_id)
                .first()
            )

            if user is None or not user.is_active:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="This account is inactive or unavailable.",
                )

    # -----------------------------------------------------
    # ISSUE APPLICATION AUTHENTICATION TOKENS
    # -----------------------------------------------------

    access_token = create_access_token(str(user.id))

    refresh_token = create_refresh_session(
        db,
        user.id,
    )

    db.commit()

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

    # Rotate the old refresh session.
    session.revoked_at = now

    new_refresh_token = create_refresh_session(
        db,
        user.id,
    )

    new_access_token = create_access_token(
        str(user.id)
    )

    db.commit()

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
