
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class DigitalTwinResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    intent_id: int
    name: str
    model_version: str
    model_data: dict
    created_at: datetime
