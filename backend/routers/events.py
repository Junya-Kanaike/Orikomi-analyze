from fastapi import APIRouter, HTTPException
from models.event import EventCreate, EventResponse
from database import get_connection

router = APIRouter(prefix="/api/events", tags=["events"])

@router.post("", response_model=EventResponse)
def create_event(event: EventCreate):
    conn = get_connection()
    try:
        cursor = conn.execute(
            "INSERT INTO events (name, event_date, description) VALUES (?, ?, ?)",
            (event.name, event.event_date, event.description),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM events WHERE id = ?", (cursor.lastrowid,)).fetchone()
        return dict(row)
    finally:
        conn.close()

@router.get("", response_model=list[EventResponse])
def list_events():
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM events ORDER BY created_at DESC").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()

@router.get("/{event_id}", response_model=EventResponse)
def get_event(event_id: int):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Event not found")
        return dict(row)
    finally:
        conn.close()

@router.delete("/{event_id}")
def delete_event(event_id: int):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Event not found")
        conn.execute("DELETE FROM events WHERE id = ?", (event_id,))
        conn.commit()
        return {"detail": "Deleted"}
    finally:
        conn.close()
