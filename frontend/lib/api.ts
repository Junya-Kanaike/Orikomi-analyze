import type { Event, Ranking, AnalysisResponse, AnalysisStatus } from "./types";

const BASE = "/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

// Events
export const fetchEvents = () => request<Event[]>("/events");

export const fetchEvent = (id: number) => request<Event>(`/events/${id}`);

export const createEvent = (data: { name: string; event_date: string; description?: string }) =>
  request<Event>("/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

export const deleteEvent = (id: number) =>
  request<{ detail: string }>(`/events/${id}`, { method: "DELETE" });

// Rankings
export const fetchRankings = (eventId: number) =>
  request<Ranking[]>(`/events/${eventId}/rankings`);

export const uploadRankings = async (eventId: number, file: File): Promise<Ranking[]> => {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${BASE}/events/${eventId}/rankings`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `HTTP ${res.status}`);
  }
  return res.json();
};

// Analysis
export const startAnalysis = (eventId: number) =>
  request<{ detail: string }>(`/events/${eventId}/analysis`, { method: "POST" });

export const fetchAnalysis = (eventId: number) =>
  request<AnalysisResponse>(`/events/${eventId}/analysis`);

export const fetchAnalysisStatus = (eventId: number) =>
  request<AnalysisStatus>(`/events/${eventId}/analysis/status`);
