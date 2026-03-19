import yfinance as yf
import pandas as pd
from datetime import datetime, timedelta
import time
from database import get_connection
from config import YFINANCE_BATCH_SIZE


def get_trading_days(event_date: str, offset: int = 15) -> tuple[str, str]:
    """Calculate date range to fetch: event_date +/- offset trading days (with margin)."""
    dt = datetime.strptime(event_date, "%Y-%m-%d")
    start = dt - timedelta(days=offset * 2 + 10)  # extra margin for holidays
    end = dt + timedelta(days=offset * 2 + 10)
    return start.strftime("%Y-%m-%d"), end.strftime("%Y-%m-%d")


def fetch_prices(tickers: list[str], event_date: str, offset: int = 15) -> dict[str, pd.DataFrame]:
    """Fetch price data for all tickers, using cache where possible."""
    start_date, end_date = get_trading_days(event_date, offset)
    conn = get_connection()

    result = {}
    tickers_to_fetch = []

    # Check cache
    for ticker in tickers:
        rows = conn.execute(
            "SELECT date, open, high, low, close, volume FROM price_cache "
            "WHERE ticker = ? AND date >= ? AND date <= ? ORDER BY date",
            (ticker, start_date, end_date),
        ).fetchall()
        if rows and len(rows) >= 5:
            df = pd.DataFrame([dict(r) for r in rows])
            df["date"] = pd.to_datetime(df["date"])
            df = df.set_index("date")
            result[ticker] = df
        else:
            tickers_to_fetch.append(ticker)

    # Batch fetch missing tickers
    for i in range(0, len(tickers_to_fetch), YFINANCE_BATCH_SIZE):
        batch = tickers_to_fetch[i:i + YFINANCE_BATCH_SIZE]
        try:
            data = yf.download(
                batch,
                start=start_date,
                end=end_date,
                group_by="ticker",
                progress=False,
                threads=True,
            )
        except Exception:
            time.sleep(2)
            data = yf.download(
                batch,
                start=start_date,
                end=end_date,
                group_by="ticker",
                progress=False,
                threads=False,
            )

        if data.empty:
            continue

        for ticker in batch:
            try:
                if len(batch) == 1:
                    df = data.copy()
                else:
                    df = data[ticker].copy()
                df = df.dropna(subset=["Close"])
                if df.empty:
                    continue

                # Flatten MultiIndex columns if present
                if hasattr(df.columns, 'levels'):
                    df.columns = [col[0] if isinstance(col, tuple) else col for col in df.columns]

                # Normalize column names to lowercase
                df.columns = [c.lower() for c in df.columns]

                result[ticker] = df

                # Cache results
                for idx, row in df.iterrows():
                    date_str = idx.strftime("%Y-%m-%d") if hasattr(idx, 'strftime') else str(idx)[:10]
                    conn.execute(
                        "INSERT OR IGNORE INTO price_cache (ticker, date, open, high, low, close, volume) "
                        "VALUES (?, ?, ?, ?, ?, ?, ?)",
                        (ticker, date_str,
                         float(row.get("open", 0)), float(row.get("high", 0)),
                         float(row.get("low", 0)), float(row.get("close", 0)),
                         int(row.get("volume", 0))),
                    )
            except (KeyError, TypeError):
                continue

        conn.commit()
        if i + YFINANCE_BATCH_SIZE < len(tickers_to_fetch):
            time.sleep(1)  # Rate limiting

    conn.close()
    return result
