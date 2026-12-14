
from typing import Any

from app.services.aws_pricing_service import (
    get_ec2_ondemand_price,
    AWSPricingError,
)


# --------------------------------------------------
# SIMULATION ASSUMPTIONS
# --------------------------------------------------

REQUESTS_PER_VCPU = {
    "low": 250,
    "medium": 150,
    "high": 75,
}

MEMORY_PER_USER_GB = 0.1 / 1024
BASE_MEMORY_GB = 1.0

HOURS_PER_MONTH = 730
DAYS_PER_MONTH = 30
NETWORK_USAGE_GB = 100


# --------------------------------------------------
# AWS EC2 INSTANCE CATALOG
# Same selection approach as Cloud Comparison.
# --------------------------------------------------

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

    return min(
        candidates,
        key=lambda item: (item[1] * item[2], item[1])
    )


# --------------------------------------------------
# MAIN SIMULATION ENGINE
# --------------------------------------------------

def simulate_infrastructure(
    model_data: dict[str, Any],
    simulated_users: int,
    requests_per_second: int,
    data_transfer_gb: float,
    workload_intensity: str,
) -> dict[str, Any]:

    if simulated_users <= 0:
        raise ValueError("Simulated users must be greater than zero.")

    if requests_per_second <= 0:
        raise ValueError("Requests per second must be greater than zero.")

    if data_transfer_gb < 0:
        raise ValueError("Data transfer cannot be negative.")

    intensity = workload_intensity.lower()

    if intensity not in REQUESTS_PER_VCPU:
        raise ValueError("Intensity must be low, medium, or high.")

    resources = model_data.get("virtual_resources", {})
    compute = resources.get("compute", {})
    storage = resources.get("storage", {})

    cpu_cores = compute.get("vcpu")
    ram_gb = compute.get("ram_gb")
    storage_gb = storage.get("capacity_gb")

    if not all(
        isinstance(value, (int, float)) and value > 0
        for value in (cpu_cores, ram_gb, storage_gb)
    ):
        raise ValueError(
            "Digital Twin has invalid infrastructure resources."
        )

    # --------------------------------------------------
    # 1. CPU UTILIZATION
    # --------------------------------------------------

    requests_capacity = (
        cpu_cores * REQUESTS_PER_VCPU[intensity]
    )

    cpu_utilization = (
        requests_per_second / requests_capacity
    ) * 100

    # --------------------------------------------------
    # 2. MEMORY UTILIZATION
    # --------------------------------------------------

    estimated_memory_gb = (
        BASE_MEMORY_GB
        + simulated_users * MEMORY_PER_USER_GB
    )

    memory_utilization = (
        estimated_memory_gb / ram_gb
    ) * 100

    # --------------------------------------------------
    # 3. NETWORK TRAFFIC
    # --------------------------------------------------

    seconds_per_month = DAYS_PER_MONTH * 24 * 60 * 60

    network_mbps = (
        data_transfer_gb * 1024 * 8
    ) / seconds_per_month

    # --------------------------------------------------
    # 4. RESPONSE LATENCY ESTIMATE
    # --------------------------------------------------

    utilization_factor = max(
        cpu_utilization,
        memory_utilization
    )

    if utilization_factor >= 100:
        latency_ms = None
        performance_status = "over_capacity"

    else:
        latency_ms = round(
            50 + (
                utilization_factor
                / (100 - utilization_factor)
            ) * 20,
            2,
        )

        performance_status = (
            "high_utilization"
            if utilization_factor >= 80
            else "within_estimated_capacity"
        )

    # --------------------------------------------------
    # 5. CLOUD COST ESTIMATION
    # --------------------------------------------------

    providers = model_data.get("providers", [])
    provider_costs = []

    source_intent = model_data.get("source_intent", {})
    default_region = source_intent.get("region", "India")

    for provider_info in providers:

        provider = provider_info.get("provider", "").lower()

        provider_region = (
            provider_info.get("region") or default_region
        )

        # ----------------------------------------------
        # AWS: OFFICIAL PRICE LIST API
        # ----------------------------------------------

        if provider == "aws":

            region = resolve_aws_region(provider_region)

            aws_instance = select_aws_instance(
                cpu_cores,
                ram_gb,
            )

            if not aws_instance:
                provider_costs.append({
                    "provider": "aws",
                    "instance_type": None,
                    "monthly_cost": None,
                    "compute_cost": None,
                    "storage_cost": None,
                    "network_cost": None,
                    "currency": "USD",
                    "pricing_source": "AWS Price List API",
                    "pricing_status": "no_matching_instance",
                    "is_estimated": False,
                    "region": region,
                    "notes": (
                        "No supported EC2 instance in the current "
                        "catalog meets the requested CPU and RAM."
                    ),
                })
                continue

            instance_type, vcpu, instance_ram = aws_instance

            try:
                aws_price = get_ec2_ondemand_price(
                    instance_type=instance_type,
                    region=region,
                )

                monthly_compute_cost = round(
                    aws_price["monthly_cost"], 2
                )

                provider_costs.append({
                    "provider": "aws",
                    "instance_type": instance_type,
                    "vcpu": vcpu,
                    "ram_gb": instance_ram,
                    "compute_cost": monthly_compute_cost,
                    "storage_cost": None,
                    "network_cost": None,
                    "monthly_cost": monthly_compute_cost,
                    "currency": "USD",
                    "pricing_source": "AWS Price List API",
                    "pricing_model": "On-Demand",
                    "pricing_status": "live_compute_pricing",
                    "is_estimated": False,
                    "region": region,
                    "notes": (
                        "Official AWS EC2 On-Demand compute price. "
                        "Calculated using 730 hours per month. "
                        "EBS storage, network transfer, taxes and "
                        "discounts are excluded."
                    ),
                })

            except AWSPricingError as error:

                provider_costs.append({
                    "provider": "aws",
                    "instance_type": instance_type,
                    "vcpu": vcpu,
                    "ram_gb": instance_ram,
                    "monthly_cost": None,
                    "compute_cost": None,
                    "storage_cost": None,
                    "network_cost": None,
                    "currency": "USD",
                    "pricing_source": "AWS Price List API",
                    "pricing_model": "On-Demand",
                    "pricing_status": "pricing_api_error",
                    "is_estimated": False,
                    "region": region,
                    "notes": str(error),
                })

        # ----------------------------------------------
        # AZURE: ILLUSTRATIVE DEMO PRICING
        # ----------------------------------------------

        elif provider == "azure":

            cpu_rate = 0.040
            ram_rate = 0.005
            storage_rate = 0.10
            network_rate = 0.08

            compute_cost = (
                cpu_cores * cpu_rate
                + ram_gb * ram_rate
            ) * HOURS_PER_MONTH

            storage_cost = storage_gb * storage_rate

            network_cost = data_transfer_gb * network_rate

            monthly_cost = (
                compute_cost
                + storage_cost
                + network_cost
            )

            provider_costs.append({
                "provider": "azure",
                "compute_cost": round(compute_cost, 2),
                "storage_cost": round(storage_cost, 2),
                "network_cost": round(network_cost, 2),
                "monthly_cost": round(monthly_cost, 2),
                "currency": "USD",
                "pricing_source": "Internal Demonstration Pricing",
                "pricing_model": "Illustrative estimate",
                "pricing_status": "illustrative_demo_rates",
                "is_estimated": True,
                "region": provider_region,
            })

        # ----------------------------------------------
        # GCP: ILLUSTRATIVE DEMO PRICING
        # ----------------------------------------------

        elif provider == "gcp":

            cpu_rate = 0.035
            ram_rate = 0.0045
            storage_rate = 0.08
            network_rate = 0.08

            compute_cost = (
                cpu_cores * cpu_rate
                + ram_gb * ram_rate
            ) * HOURS_PER_MONTH

            storage_cost = storage_gb * storage_rate

            network_cost = data_transfer_gb * network_rate

            monthly_cost = (
                compute_cost
                + storage_cost
                + network_cost
            )

            provider_costs.append({
                "provider": "gcp",
                "compute_cost": round(compute_cost, 2),
                "storage_cost": round(storage_cost, 2),
                "network_cost": round(network_cost, 2),
                "monthly_cost": round(monthly_cost, 2),
                "currency": "USD",
                "pricing_source": "Internal Demonstration Pricing",
                "pricing_model": "Illustrative estimate",
                "pricing_status": "illustrative_demo_rates",
                "is_estimated": True,
                "region": provider_region,
            })

    # --------------------------------------------------
    # 6. RECOMMENDATIONS
    # --------------------------------------------------

    recommendations = []

    if cpu_utilization >= 80:
        recommendations.append(
            "Evaluate additional CPU capacity and simulate again."
        )

    if memory_utilization >= 80:
        recommendations.append(
            "Evaluate additional RAM capacity and simulate again."
        )

    if performance_status == "over_capacity":
        recommendations.append(
            "The requested workload exceeds the estimated resource capacity."
        )

    if not recommendations:
        recommendations.append(
            "The configuration is within the prototype model's estimated capacity."
        )

    # --------------------------------------------------
    # 7. FINAL SIMULATION RESPONSE
    # --------------------------------------------------

    return {
        "simulation_inputs": {
            "simulated_users": simulated_users,
            "requests_per_second": requests_per_second,
            "data_transfer_gb": data_transfer_gb,
            "workload_intensity": intensity,
        },

        "infrastructure": {
            "cpu_cores": cpu_cores,
            "ram_gb": ram_gb,
            "storage_gb": storage_gb,
        },

        "simulation_results": {
            "estimated_cpu_utilization": round(
                cpu_utilization, 2
            ),
            "estimated_memory_utilization": round(
                memory_utilization, 2
            ),
            "estimated_network_traffic_mbps": round(
                network_mbps, 2
            ),
            "estimated_response_latency_ms": latency_ms,
            "performance_status": performance_status,
        },

        "monthly_cost_estimates": provider_costs,

        "recommendations": recommendations,

        "model_assumptions": [
            "CPU capacity uses illustrative requests-per-vCPU assumptions.",
            "Memory assumes 0.1 MB per simulated user and 1 GB base usage.",
            "Network traffic represents average monthly data-transfer throughput.",
            "Latency is a heuristic estimate, not measured application latency.",
            "AWS uses official EC2 On-Demand compute pricing when available.",
            "AWS storage, network transfer, taxes and discounts are excluded.",
            "Azure and GCP use illustrative internal demonstration rates.",
            "Results are estimates, not production performance guarantees.",
        ],
    }
