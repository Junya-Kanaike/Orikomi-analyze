import pandas as pd
import numpy as np
from scipy import stats
from database import get_connection
from services.price_fetcher import fetch_prices
from config import TRADING_DAYS_OFFSET


# In-memory status tracking
_analysis_status: dict[int, dict] = {}


def get_status(event_id: int) -> dict:
    return _analysis_status.get(event_id, {"status": "idle", "progress": 0, "message": ""})


def set_status(event_id: int, status: str, progress: float = 0, message: str = ""):
    _analysis_status[event_id] = {"status": status, "progress": progress, "message": message}


def run_analysis(event_id: int, offset: int = TRADING_DAYS_OFFSET):
    """Run full correlation analysis for an event."""
    conn = get_connection()
    try:
        # Load event
        event = conn.execute("SELECT * FROM events WHERE id = ?", (event_id,)).fetchone()
        if not event:
            raise ValueError("Event not found")
        event_date = event["event_date"]

        # Load rankings
        rankings = conn.execute(
            "SELECT ticker, impact_score FROM rankings WHERE event_id = ? ORDER BY impact_score DESC",
            (event_id,),
        ).fetchall()
        if not rankings:
            raise ValueError("No rankings found for this event")

        tickers = [r["ticker"] for r in rankings]
        scores = {r["ticker"]: r["impact_score"] for r in rankings}

        set_status(event_id, "running", 0.1, "株価データ取得中...")

        # Fetch prices
        price_data = fetch_prices(tickers, event_date, offset)

        set_status(event_id, "running", 0.5, "相関計算中...")

        # Find the event date's position in trading days
        event_dt = pd.Timestamp(event_date)

        # Clear old results
        conn.execute("DELETE FROM analysis_results WHERE event_id = ?", (event_id,))

        # Calculate correlations for each day offset
        for correlation_type in ["daily", "cumulative"]:
            for day_off in range(-offset, offset + 1):
                returns_list = []
                score_list = []

                for ticker in tickers:
                    if ticker not in price_data:
                        continue
                    df = price_data[ticker]
                    if df.empty:
                        continue

                    # Find trading days relative to event date
                    dates = df.index.sort_values()
                    # Find the closest trading day to event_date
                    diffs = abs(dates - event_dt)
                    base_idx = diffs.argmin()

                    target_idx = base_idx + day_off
                    if target_idx < 0 or target_idx >= len(dates):
                        continue

                    if correlation_type == "daily":
                        # Daily return at offset
                        if target_idx < 1:
                            continue
                        price_now = df.iloc[target_idx]["close"]
                        price_prev = df.iloc[target_idx - 1]["close"]
                        if price_prev == 0:
                            continue
                        ret = (price_now - price_prev) / price_prev
                    else:
                        # Cumulative return from event date
                        base_price = df.iloc[base_idx]["close"]
                        target_price = df.iloc[target_idx]["close"]
                        if base_price == 0:
                            continue
                        ret = (target_price - base_price) / base_price

                    returns_list.append(ret)
                    score_list.append(scores[ticker])

                n = len(returns_list)
                corr = None
                p_val = None
                mean_ret = None

                if n >= 5:
                    try:
                        corr_result = stats.spearmanr(score_list, returns_list)
                        corr = float(corr_result.statistic) if not np.isnan(corr_result.statistic) else None
                        p_val = float(corr_result.pvalue) if not np.isnan(corr_result.pvalue) else None
                    except Exception:
                        pass
                    mean_ret = float(np.mean(returns_list))

                conn.execute(
                    "INSERT OR REPLACE INTO analysis_results "
                    "(event_id, day_offset, correlation_coefficient, p_value, n_stocks, mean_return, correlation_type) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (event_id, day_off, corr, p_val, n, mean_ret, correlation_type),
                )

            progress = 0.75 if correlation_type == "daily" else 0.95
            set_status(event_id, "running", progress, f"{correlation_type}相関計算完了")

        conn.execute(
            "UPDATE events SET status = 'analyzed', updated_at = datetime('now') WHERE id = ?",
            (event_id,),
        )
        conn.commit()
        set_status(event_id, "completed", 1.0, "分析完了")

    except Exception as e:
        set_status(event_id, "error", 0, str(e))
        raise
    finally:
        conn.close()


def get_analysis_results(event_id: int) -> dict:
    """Get analysis results with summary."""
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM analysis_results WHERE event_id = ? ORDER BY correlation_type, day_offset",
            (event_id,),
        ).fetchall()

        points = [dict(r) for r in rows]

        # Generate summary from cumulative correlation
        cumulative = [p for p in points if p["correlation_type"] == "cumulative" and p["correlation_coefficient"] is not None]

        summary = None
        if cumulative:
            # Find peak (highest absolute correlation)
            peak = max(cumulative, key=lambda p: abs(p["correlation_coefficient"]))
            peak_day = peak["day_offset"]
            peak_corr = peak["correlation_coefficient"]

            # Find priced-in start: first day where |corr| > 0.3 before peak
            pre_peak = [p for p in cumulative if p["day_offset"] <= peak_day]
            priced_in_start = None
            for p in pre_peak:
                if abs(p["correlation_coefficient"]) >= 0.3:
                    priced_in_start = p["day_offset"]
                    break

            # Find priced-in complete: first day after peak where |corr| drops below 0.2
            post_peak = [p for p in cumulative if p["day_offset"] > peak_day]
            priced_in_complete = None
            for p in post_peak:
                if abs(p["correlation_coefficient"]) < 0.2:
                    priced_in_complete = p["day_offset"]
                    break

            summary = {
                "peak_day": peak_day,
                "peak_correlation": round(peak_corr, 4),
                "priced_in_start": priced_in_start,
                "priced_in_complete": priced_in_complete,
            }

        return {"event_id": event_id, "points": points, "summary": summary}
    finally:
        conn.close()
