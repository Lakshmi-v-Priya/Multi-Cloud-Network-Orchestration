import boto3
from botocore.exceptions import BotoCoreError, ClientError


def discover_ec2_instances(region_name: str, profile_name: str = "multicloud"):
    """
    Discover EC2 instances in a specified AWS region.

    Read-only operation. Does not create, modify, start,
    stop, or terminate any AWS resources.
    """

    try:
        session = boto3.Session(profile_name=profile_name)

        ec2 = session.client(
            "ec2",
            region_name=region_name
        )

        instances = []
        paginator = ec2.get_paginator("describe_instances")

        for page in paginator.paginate():
            for reservation in page.get("Reservations", []):
                for instance in reservation.get("Instances", []):

                    tags = {
                        tag["Key"]: tag["Value"]
                        for tag in instance.get("Tags", [])
                    }

                    instances.append({
                        "instance_id": instance.get("InstanceId"),
                        "name": tags.get("Name", "Unnamed"),
                        "instance_type": instance.get("InstanceType"),
                        "state": instance.get("State", {}).get("Name"),
                        "region": region_name,
                        "availability_zone": instance.get(
                            "Placement", {}
                        ).get("AvailabilityZone"),
                        "private_ip": instance.get("PrivateIpAddress"),
                        "public_ip": instance.get("PublicIpAddress"),
                        "launch_time": (
                            instance.get("LaunchTime").isoformat()
                            if instance.get("LaunchTime")
                            else None
                        ),
                    })

        return {
            "success": True,
            "provider": "AWS",
            "region": region_name,
            "total_instances": len(instances),
            "instances": instances,
        }

    except (BotoCoreError, ClientError) as error:
        return {
            "success": False,
            "provider": "AWS",
            "region": region_name,
            "message": "Unable to retrieve EC2 instances.",
            "error_type": type(error).__name__,
        }

    except Exception as error:
        return {
            "success": False,
            "provider": "AWS",
            "region": region_name,
            "message": "Unexpected error during EC2 discovery.",
            "error_type": type(error).__name__,
        }