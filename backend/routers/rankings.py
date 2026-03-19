from fastapi import APIRouter, HTTPException, UploadFile, File
from models.stock import RankingResponse
from services.csv_parser import parse_csv
from database import get_connection

router = APIRouter(prefix="/api/events/{event_id}/rankings", tags=["rankings"])


@router.post("", response_model=list[RankingResponse])
async def upload_rankings(event_id: int, file: UploadFile = File(...)):
    conn = get_connection()
    try:
        # Verify event exists
        event = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        raw_bytes = await file.read()
        try:
            items = parse_csv(raw_bytes)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))

        # Delete existing rankings for this event
        conn.execute("DELETE FROM rankings WHERE event_id = ?", (event_id,))

        # Insert new rankings
        for item in items:
            conn.execute(
                "INSERT INTO rankings (event_id, ticker, impact_score, company_name) "
                "VALUES (?, ?, ?, ?)",
                (event_id, item.ticker, item.impact_score, item.company_name),
            )

        # Update event status
        conn.execute(
            "UPDATE events SET status = 'rankings_uploaded', updated_at = datetime('now') WHERE id = ?",
            (event_id,),
        )
        conn.commit()

        rows = conn.execute(
            "SELECT * FROM rankings WHERE event_id = ? ORDER BY impact_score DESC",
            (event_id,),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@router.get("", response_model=list[RankingResponse])
def get_rankings(event_id: int):
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM rankings WHERE event_id = ? ORDER BY impact_score DESC",
            (event_id,),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()
