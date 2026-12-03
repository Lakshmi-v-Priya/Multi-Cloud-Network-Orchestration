
import json
from decimal import Decimal, InvalidOperation

import boto3
from botocore.exceptions import BotoCoreError, ClientError


HOURS_PER_MONTH = 730
PRICING_API_REGION = "us-east-1"


class AWSPricingError(Exception):
    """Raised when AWS EC2 pricing cannot be retrieved."""


def get_ec2_ondemand_price(
    instance_type: str,
    region: str,
    operating_system: str = "Linux",
    profile_name: str = "multicloud",
):
    """
    Retrieve AWS EC2 On-Demand hourly pricing.

    Pricing is retrieved from the AWS Price List API.
    This function does not create or modify AWS resources.
    """

    try:
        session = boto3.Session(profile_name=profile_name)

        pricing_client = session.client(
            "pricing",
            region_name=PRICING_API_REGION,
        )

        filters = [
            {
                "Type": "TERM_MATCH",
                "Field": "instanceType",
                "Value": instance_type,
            },
            {
                "Type": "TERM_MATCH",
                "Field": "regionCode",
                "Value": region,
            },
            {
                "Type": "TERM_MATCH",
                "Field": "operatingSystem",
                "Value": operating_system,
            },
            {
                "Type": "TERM_MATCH",
                "Field": "tenancy",
                "Value": "Shared",
            },
            {
                "Type": "TERM_MATCH",
                "Field": "preInstalledSw",
                "Value": "NA",
            },
            {
                "Type": "TERM_MATCH",
                "Field": "capacitystatus",
                "Value": "Used",
            },
            {
                "Type": "TERM_MATCH",
                "Field": "licenseModel",
                "Value": "No License required",
            },
        ]

        response = pricing_client.get_products(
            ServiceCode="AmazonEC2",
            Filters=filters,
            MaxResults=100,
        )

        if not response.get("PriceList"):
            raise AWSPricingError(
                f"No AWS pricing found for {instance_type} in {region}."
            )

        for product_json in response["PriceList"]:
            product = json.loads(product_json)

            attributes = product.get("product", {}).get(
                "attributes", {}
            )

            ondemand_terms = (
                product.get("terms", {}).get("OnDemand", {})
            )

            # Convert AWS memory metadata into a numeric GiB value.
            memory_value = attributes.get("memory", "0 GiB")
            memory_gb = float(
                memory_value.replace(" GiB", "").strip()
            )

            # Extract the instance family.
            instance_family = instance_type.rsplit(".", 1)[0]

            for term in ondemand_terms.values():
                dimensions = term.get("priceDimensions", {})

                for dimension in dimensions.values():
                    if dimension.get("unit") != "Hrs":
                        continue

                    usd_value = dimension.get(
                        "pricePerUnit", {}
                    ).get("USD")

                    if usd_value is None:
                        continue

                    try:
                        hourly_price = Decimal(usd_value)
                    except InvalidOperation:
                        continue

                    return {
                        "success": True,
                        "provider": "AWS",
                        "instance_type": instance_type,
                        "instance_family": instance_family,
                        "region": region,
                        "operating_system": operating_system,
                        "vcpu": int(attributes.get("vcpu", 0)),
                        "memory_gb": memory_gb,
                        "hourly_cost": float(hourly_price),
                        "monthly_cost": float(
                            hourly_price * HOURS_PER_MONTH
                        ),
                        "annual_cost": float(
                            hourly_price * HOURS_PER_MONTH * 12
                        ),
                        "currency": "USD",
                        "pricing_model": "On-Demand",
                        "pricing_unit": "Per hour",
                        "pricing_source": "AWS Price List API",
                        "effective_date": next(
                            (
                                item.get("effectiveDate")
                                for item in ondemand_terms.values()
                                if item.get("effectiveDate")
                            ),
                            None,
                        ),
                        "is_estimated": True,
                        "notes": (
                            "Compute-only estimate based on AWS "
                            "On-Demand pricing and 730 hours "
                            "per month. Excludes EBS storage, "
                            "data transfer, taxes, discounts, "
                            "and additional charges."
                        ),
                    }

        raise AWSPricingError(
            f"No hourly USD On-Demand price found for "
            f"{instance_type} in {region}."
        )

    except AWSPricingError:
        raise

    except (BotoCoreError, ClientError) as error:
        raise AWSPricingError(
            f"AWS pricing request failed: {error}"
        ) from error

    except Exception as error:
        raise AWSPricingError(
            f"Unexpected pricing error: {error}"
        ) from error


def get_ec2_ondemand_prices(
    instance_types: list,
    regions: list,
    operating_system: str = "Linux",
    profile_name: str = "multicloud",
):
    """
    Retrieve EC2 On-Demand prices for multiple instance types
    across multiple AWS regions.

    Uses the existing single-instance pricing function.
    Does not create or modify AWS resources.
    """

    results = []
    errors = []

    for region in regions:
        for instance_type in instance_types:

            try:
                price = get_ec2_ondemand_price(
                    instance_type=instance_type,
                    region=region,
                    operating_system=operating_system,
                    profile_name=profile_name,
                )

                results.append(price)

            except AWSPricingError as error:
                errors.append({
                    "instance_type": instance_type,
                    "region": region,
                    "error": str(error),
                })

    return {
        "success": len(results) > 0,
        "total_requested": len(instance_types) * len(regions),
        "total_successful": len(results),
        "total_failed": len(errors),
        "operating_system": operating_system,
        "pricing_results": results,
        "errors": errors,
    }
