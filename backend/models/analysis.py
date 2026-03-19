from pydantic import BaseModel
from typing import Optional

class AnalysisPoint(BaseModel):
    day_offset: int
    correlation_coefficient: Optional[float]
    p_value: Optional[float]
    n_stocks: int
    mean_return: Optional[float]
    correlation_type: str

class AnalysisSummary(BaseModel):
    peak_day: Optional[int]
    peak_correlation: Optional[float]
    priced_in_start: Optional[int]
    priced_in_complete: Optional[int]

class AnalysisResponse(BaseModel):
    event_id: int
    points: list[AnalysisPoint]
    summary: Optional[AnalysisSummary]

class AnalysisStatus(BaseModel):
    event_id: int
    status: str
    progress: Optional[float] = None
    message: Optional[str] = None
