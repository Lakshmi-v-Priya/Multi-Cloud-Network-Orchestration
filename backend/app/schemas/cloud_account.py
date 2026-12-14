
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class CloudAccountCreate(BaseModel):
    provider: Literal["AWS"] = "AWS"

    display_name: str = Field(min_length=2, max_length=100)
    account_identifier: str = Field(
        min_length=12,
        max_length=12,
        pattern=r"^\d{12}$",
    )
    role_arn: str = Field(min_length=20, max_length=255)
    default_region: str = Field(
        default="ap-south-1",
        min_length=3,
        max_length=50,
        pattern=r"^[a-z]{2}(-gov)?-[a-z]+-\d$",
    )

    @field_validator("display_name")
    @classmethod
    def clean_display_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Display name cannot be empty.")
        return value

    @field_validator("role_arn")
    @classmethod
    def validate_role_arn(cls, value: str) -> str:
        value = value.strip()

        if not value.startswith("arn:aws:iam::"):
            raise ValueError("Enter a valid AWS IAM role ARN.")

        parts = value.split(":", 5)
        if len(parts) != 6 or parts[2] != "iam":
            raise ValueError("Enter a valid AWS IAM role ARN.")

        account_part = parts[4]
        resource_part = parts[5]

        if not (
            len(account_part) == 12
            and account_part.isdigit()
            and resource_part.startswith("role/")
            and len(resource_part) > 5
        ):
            raise ValueError("Enter a valid AWS IAM role ARN.")

        return value

    @model_validator(mode="after")
    def account_must_match_role_arn(self):
        arn_account_id = self.role_arn.split(":")[4]

        if arn_account_id != self.account_identifier:
            raise ValueError(
                "The AWS account ID must match the account ID in the role ARN."
            )

        return self


class CloudAccountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    provider: str
    display_name: str
    account_identifier: str
    role_arn: str | None
    default_region: str
    connection_status: str
    created_at: datetime
    updated_at: datetime
