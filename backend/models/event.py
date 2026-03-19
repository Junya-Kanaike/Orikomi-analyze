from pydantic import BaseModel
from typing import Optional

class EventCreate(BaseModel):
    name: str
    event_date: str  # YYYY-MM-DD
    description: Optional[str] = ""

class EventResponse(BaseModel):
    id: int
    name: str
    event_date: str
    description: str
    status: str
    created_at: str
    updated_at: str
