from pydantic import BaseModel
from typing import Optional

class RankingItem(BaseModel):
    ticker: str
    impact_score: float
    company_name: Optional[str] = ""

class RankingResponse(BaseModel):
    id: int
    event_id: int
    ticker: str
    impact_score: float
    company_name: str
