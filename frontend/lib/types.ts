export interface Event {
  id: number;
  name: string;
  event_date: string;
  description: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Ranking {
  id: number;
  event_id: number;
  ticker: string;
  impact_score: number;
  company_name: string;
}

export interface AnalysisPoint {
  day_offset: number;
  correlation_coefficient: number | null;
  p_value: number | null;
  n_stocks: number;
  mean_return: number | null;
  correlation_type: string;
}

export interface AnalysisSummary {
  peak_day: number | null;
  peak_correlation: number | null;
  priced_in_start: number | null;
  priced_in_complete: number | null;
}

export interface AnalysisResponse {
  event_id: number;
  points: AnalysisPoint[];
  summary: AnalysisSummary | null;
}

export interface AnalysisStatus {
  event_id: number;
  status: string;
  progress: number | null;
  message: string | null;
}
