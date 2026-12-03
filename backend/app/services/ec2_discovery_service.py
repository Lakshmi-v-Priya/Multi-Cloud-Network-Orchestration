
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

        ec2 = session.client("ec2", region_name=region_name)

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


def get_available_aws_regions(profile_name: str = "multicloud"):
    """
    Retrieve AWS regions available to the account.

    Read-only AWS operation.
    """
    try:
        session = boto3.Session(profile_name=profile_name)

        ec2 = session.client("ec2", region_name="us-east-1")

        response = ec2.describe_regions(
            AllRegions=False
        )

        regions = [
            {
                "region_name": region["RegionName"],
                "endpoint": region.get("Endpoint"),
            }
            for region in response.get("Regions", [])
        ]

        return {
            "success": True,
            "provider": "AWS",
            "total_regions": len(regions),
            "regions": regions,
        }

    except (BotoCoreError, ClientError) as error:
        return {
            "success": False,
            "provider": "AWS",
            "message": "Unable to retrieve AWS regions.",
            "error_type": type(error).__name__,
        }

    except Exception as error:
        return {
            "success": False,
            "provider": "AWS",
            "message": "Unexpected error while retrieving AWS regions.",
            "error_type": type(error).__name__,
        }


def discover_ec2_instances_multi_region(
    region_names: list,
    profile_name: str = "multicloud"
):
    """
    Discover EC2 instances across multiple AWS regions.

    Read-only operation. Each region is queried independently.
    Partial failures do not prevent results from other regions.
    """
    unique_regions = list(dict.fromkeys(region_names))

    region_results = []
    all_instances = []
    failed_regions = []

    for region_name in unique_regions:
        result = discover_ec2_instances(
            region_name=region_name,
            profile_name=profile_name
        )

        region_results.append(result)

        if result["success"]:
            all_instances.extend(result["instances"])
        else:
            failed_regions.append(region_name)

    successful_regions = [
        result["region"]
        for result in region_results
        if result["success"]
    ]

    return {
        "success": len(failed_regions) == 0,
        "provider": "AWS",
        "requested_regions": unique_regions,
        "successful_regions": successful_regions,
        "failed_regions": failed_regions,
        "total_regions_checked": len(unique_regions),
        "total_instances": len(all_instances),
        "instances": all_instances,
        "region_results": region_results,
    }
