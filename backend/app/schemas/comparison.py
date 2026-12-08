
from typing import List
from pydantic import BaseModel, ConfigDict


class CloudResourceComparison(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    provider: str
    instance_type: str

    vcpu: int
    ram_gb: float

    # Monthly cost breakdown (USD)
    estimated_monthly_cost: float | None = None
    compute_cost: float | None = None
    storage_cost: float | None = None
    network_cost: float | None = None

    currency: str = "USD"
    storage_type: str

    # Pricing transparency
    pricing_source: str
    pricing_model: str
    is_estimated: bool
    region: str
    notes: str


class ComparisonResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    intent_id: int
    workload: str
    comparison_results: List[CloudResourceComparison]
