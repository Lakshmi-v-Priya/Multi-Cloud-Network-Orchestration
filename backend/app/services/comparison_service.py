
from app.schemas.comparison import CloudResourceComparison

from app.services.aws_pricing_service import (
    get_ec2_ondemand_price,
    AWSPricingError,
)

HOURS_PER_MONTH = 730
NETWORK_USAGE_GB = 100

# Illustrative demonstration rates only.
# These are NOT official Azure or GCP prices.
DEMO_RATES = {
    "Azure": {
        "cpu_per_hour": 0.040,
        "ram_per_gb_hour": 0.005,
        "storage_per_gb_month": 0.10,
        "network_per_gb": 0.08,
    },
    "GCP": {
        "cpu_per_hour": 0.035,
        "ram_per_gb_hour": 0.0045,
        "storage_per_gb_month": 0.08,
        "network_per_gb": 0.08,
    },
}

# Common representative EC2 configurations.
# Select only configurations that meet both requirements.
AWS_INSTANCE_CATALOG = [
    ("t3.medium", 2, 4),
    ("t3.large", 2, 8),
    ("t3.xlarge", 4, 16),
    ("t3.2xlarge", 8, 32),
    ("m5.large", 2, 8),
    ("m5.xlarge", 4, 16),
    ("m5.2xlarge", 8, 32),
    ("m5.4xlarge", 16, 64),
]


def resolve_aws_region(region):
    region_map = {
        "India": "ap-south-1",
        "Mumbai": "ap-south-1",
        "ap-south-1": "ap-south-1",
    }

    return region_map.get(region, region)


def select_aws_instance(cpu, ram):
    candidates = [
        item for item in AWS_INSTANCE_CATALOG
        if item[1] >= cpu and item[2] >= ram
    ]

    if not candidates:
        return None

    # Prefer the smallest suitable configuration.
    return min(
        candidates,
        key=lambda item: (item[1] * item[2], item[1])
    )


def calculate_demo_price(provider, intent):
    rates = DEMO_RATES[provider]

    compute_cost = (
        intent.cpu * rates["cpu_per_hour"]
        + intent.ram * rates["ram_per_gb_hour"]
    ) * HOURS_PER_MONTH

    storage_cost = (
        intent.storage * rates["storage_per_gb_month"]
    )

    network_cost = (
        NETWORK_USAGE_GB * rates["network_per_gb"]
    )

    total = compute_cost + storage_cost + network_cost

    return {
        "compute": round(compute_cost, 2),
        "storage": round(storage_cost, 2),
        "network": round(network_cost, 2),
        "total": round(total, 2),
    }


def compare_cloud_resources(intent):
    results = []

    region = resolve_aws_region(intent.region)

    # --------------------------------------------------
    # AWS: Existing AWS Price List API
    # --------------------------------------------------
    aws_instance = select_aws_instance(
        intent.cpu,
        intent.ram,
    )

    if aws_instance:
        instance_type, vcpu, ram_gb = aws_instance

        try:
            aws_price = get_ec2_ondemand_price(
                instance_type=instance_type,
                region=region,
            )

            results.append(
                CloudResourceComparison(
                    provider="AWS",
                    instance_type=instance_type,
                    vcpu=vcpu,
                    ram_gb=ram_gb,
                    estimated_monthly_cost=round(
                        aws_price["monthly_cost"], 2
                    ),
                    compute_cost=round(
                        aws_price["monthly_cost"], 2
                    ),
                    storage_cost=None,
                    network_cost=None,
                    currency="USD",
                    storage_type="EBS SSD (excluded from price)",
                    pricing_source="AWS Price List API",
                    pricing_model="On-Demand",
                    is_estimated=False,
                    region=region,
                    notes=(
                        "AWS official On-Demand compute list price. "
                        "730 hours per month. Storage, networking, "
                        "taxes and discounts are excluded."
                    ),
                )
            )

        except AWSPricingError as error:
            results.append(
                CloudResourceComparison(
                    provider="AWS",
                    instance_type=instance_type,
                    vcpu=vcpu,
                    ram_gb=ram_gb,
                    estimated_monthly_cost=None,
                    currency="USD",
                    storage_type="EBS SSD",
                    pricing_source="AWS Price List API",
                    pricing_model="On-Demand",
                    is_estimated=False,
                    region=region,
                    notes=f"AWS pricing unavailable: {error}",
                )
            )

    # --------------------------------------------------
    # Azure and GCP: Demonstration estimates
    # --------------------------------------------------
    provider_details = {
        "Azure": {
            "instance": f"Demo VM ({intent.cpu} vCPU, {intent.ram} GB)",
            "storage": "Azure Managed SSD",
            "region": "centralindia",
        },
        "GCP": {
            "instance": f"Demo VM ({intent.cpu} vCPU, {intent.ram} GB)",
            "storage": "Persistent SSD",
            "region": "asia-south1",
        },
    }

    for provider, details in provider_details.items():
        price = calculate_demo_price(provider, intent)

        results.append(
            CloudResourceComparison(
                provider=provider,
                instance_type=details["instance"],
                vcpu=intent.cpu,
                ram_gb=intent.ram,
                estimated_monthly_cost=price["total"],
                compute_cost=price["compute"],
                storage_cost=price["storage"],
                network_cost=price["network"],
                currency="USD",
                storage_type=details["storage"],
                pricing_source="Internal Demonstration Pricing",
                pricing_model="Illustrative estimate",
                is_estimated=True,
                region=details["region"],
                notes=(
                    "Demonstration pricing only; not an official "
                    "provider quote. Assumes 730 compute hours and "
                    "100 GB outbound data transfer per month. "
                    "Taxes and discounts are excluded."
                ),
            )
        )

    return results
