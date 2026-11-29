import boto3
from botocore.exceptions import (
    BotoCoreError,
    ClientError,
    ProfileNotFound,
)


def verify_aws_connection(profile_name: str = "multicloud"):
    """
    Verify AWS authentication using a local AWS CLI profile.
    This function only calls STS GetCallerIdentity.
    It does not create or modify cloud resources.
    """

    try:
        session = boto3.Session(profile_name=profile_name)

        sts_client = session.client("sts")

        identity = sts_client.get_caller_identity()

        return {
            "success": True,
            "provider": "AWS",
            "connection": "connected",
            "profile": profile_name,
            "user_id": identity.get("UserId"),
            "account_id": identity.get("Account"),
            "arn": identity.get("Arn"),
            "message": "AWS authentication verified successfully.",
        }

    except ProfileNotFound:
        return {
            "success": False,
            "provider": "AWS",
            "connection": "failed",
            "message": f"AWS profile '{profile_name}' was not found.",
        }

    except (BotoCoreError, ClientError) as error:
        return {
            "success": False,
            "provider": "AWS",
            "connection": "failed",
            "message": "Unable to verify AWS credentials or permissions.",
            "error_type": type(error).__name__,
        }

    except Exception as error:
        return {
            "success": False,
            "provider": "AWS",
            "connection": "failed",
            "message": "Unexpected error while connecting to AWS.",
            "error_type": type(error).__name__,
        }