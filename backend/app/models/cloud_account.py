
from datetime import datetime

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class CloudAccount(Base):
    __tablename__ = "cloud_accounts"

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "provider",
            "account_identifier",
            name="uq_user_cloud_account",
        ),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    provider: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="AWS",
        server_default="AWS",
    )

    display_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    account_identifier: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    role_arn: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    default_region: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="ap-south-1",
        server_default="ap-south-1",
    )

    connection_status: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="pending",
        server_default="pending",
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )
