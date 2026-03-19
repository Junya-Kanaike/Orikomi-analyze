from fastapi import APIRouter, HTTPException
from threading import Thread
from models.analysis import AnalysisResponse, AnalysisStatus
from services.correlation_engine import run_analysis, get_analysis_results, get_status
from database import get_connection

router = APIRouter(prefix="/api/events/{event_id}/analysis", tags=["analysis"])


@router.post("")
def start_analysis(event_id: int):
    conn = get_connection()
    try:
        event = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        rankings = conn.execute(
            "SELECT COUNT(*) as cnt FROM rankings WHERE event_id = ?", (event_id,)
        ).fetchone()
        if rankings["cnt"] == 0:
            raise HTTPException(status_code=400, detail="ランキングデータが未アップロードです")
    finally:
        conn.close()

    # Check if already running
    status = get_status(event_id)
    if status["status"] == "running":
        raise HTTPException(status_code=409, detail="分析が既に実行中です")

    # Run in background thread
    thread = Thread(target=run_analysis, args=(event_id,), daemon=True)
    thread.start()

    return {"detail": "分析を開始しました", "event_id": event_id}


@router.get("", response_model=AnalysisResponse)
def get_results(event_id: int):
    conn = get_connection()
    try:
        event = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")
    finally:
        conn.close()

    results = get_analysis_results(event_id)
    if not results["points"]:
        raise HTTPException(status_code=404, detail="分析結果がありません。先に分析を実行してください。")
    return results


@router.get("/status", response_model=AnalysisStatus)
def analysis_status(event_id: int):
    status = get_status(event_id)
    return AnalysisStatus(
        event_id=event_id,
        status=status["status"],
        progress=status.get("progress"),
        message=status.get("message"),
    )
