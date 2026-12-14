
from pydantic import BaseModel, Field


class SimulationRequest(BaseModel):
    simulated_users: int = Field(gt=0)
    requests_per_second: int = Field(gt=0)
    data_transfer_gb: float = Field(ge=0)
    workload_intensity: str = Field(
        pattern="^(low|medium|high)$"
    )
