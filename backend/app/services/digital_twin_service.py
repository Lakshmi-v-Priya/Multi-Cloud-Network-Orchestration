
from app.models.intent import Intent


def generate_digital_twin_model(intent: Intent) -> dict:
    """
    Generate a virtual infrastructure representation
    from an existing saved infrastructure intent.

    This phase creates a model only. It does not deploy
    or provision real cloud resources.
    """

    providers = intent.providers or []

    virtual_providers = []

    for provider in providers:
        virtual_providers.append(
            {
                "provider": provider,
                "region": intent.region,
                "compute": {
                    "vcpu": intent.cpu,
                    "ram_gb": intent.ram,
                    "virtual_machine_count": 1,
                },
                "storage": {
                    "capacity_gb": intent.storage,
                    "storage_status": "virtual",
                },
                "network": {
                    "latency_requirement": intent.latency,
                    "availability_requirement": intent.availability,
                    "status": "not_simulated_yet",
                },
            }
        )

    return {
        "model_type": "Cloud Infrastructure Digital Twin",
        "model_version": "1.0",
        "simulation_status": "model_created",
        "deployment_status": "not_deployed",
        "source_intent": {
            "id": intent.id,
            "description": intent.description,
            "workload": intent.workload,
            "expected_users": intent.users,
            "budget": intent.budget,
            "currency": intent.currency,
        },
        "virtual_resources": {
            "compute": {
                "vcpu": intent.cpu,
                "ram_gb": intent.ram,
            },
            "storage": {
                "capacity_gb": intent.storage,
            },
        },
        "providers": virtual_providers,
        "assumptions": [
            "One virtual machine is represented per selected provider.",
            "CPU, RAM and storage are copied from the saved intent.",
            "No real cloud resources have been provisioned.",
            "Performance and network simulation are not included in Phase 1.",
            "The model represents requested infrastructure, not measured performance.",
        ],
    }
