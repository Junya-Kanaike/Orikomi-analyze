import csv
import io
import chardet
from models.stock import RankingItem
from config import MIN_TICKERS, MAX_TICKERS


def detect_encoding(raw_bytes: bytes) -> str:
    result = chardet.detect(raw_bytes)
    encoding = result.get("encoding", "utf-8")
    if encoding and encoding.lower().startswith("ascii"):
        encoding = "utf-8"
    return encoding or "utf-8"


def normalize_ticker(ticker: str) -> str:
    ticker = ticker.strip()
    if not ticker.endswith(".T"):
        # Remove existing exchange suffix if present, then add .T
        if "." in ticker:
            ticker = ticker.split(".")[0]
        ticker = ticker + ".T"
    return ticker


def parse_csv(raw_bytes: bytes) -> list[RankingItem]:
    encoding = detect_encoding(raw_bytes)
    text = raw_bytes.decode(encoding)
    # Remove BOM if present
    text = text.lstrip("\ufeff")

    reader = csv.DictReader(io.StringIO(text))

    # Validate headers
    if not reader.fieldnames:
        raise ValueError("CSVヘッダーが読み取れません")
    lower_fields = [f.strip().lower() for f in reader.fieldnames]
    if "ticker" not in lower_fields or "impact_score" not in lower_fields:
        raise ValueError("CSVには 'ticker' と 'impact_score' カラムが必要です")

    # Build field mapping (case-insensitive)
    field_map = {}
    for original, lowered in zip(reader.fieldnames, lower_fields):
        field_map[lowered] = original

    items = []
    seen_tickers = set()
    for i, row in enumerate(reader, start=2):
        ticker_raw = row.get(field_map["ticker"], "").strip()
        score_raw = row.get(field_map["impact_score"], "").strip()
        company_name = row.get(field_map.get("company_name", ""), "").strip() if "company_name" in field_map else ""

        if not ticker_raw or not score_raw:
            continue

        try:
            score = float(score_raw)
        except ValueError:
            raise ValueError(f"{i}行目: impact_score '{score_raw}' は数値ではありません")

        ticker = normalize_ticker(ticker_raw)
        if ticker in seen_tickers:
            continue
        seen_tickers.add(ticker)

        items.append(RankingItem(
            ticker=ticker,
            impact_score=score,
            company_name=company_name,
        ))

    if len(items) < MIN_TICKERS:
        raise ValueError(f"最低{MIN_TICKERS}銘柄が必要です（現在: {len(items)}銘柄）")
    if len(items) > MAX_TICKERS:
        raise ValueError(f"最大{MAX_TICKERS}銘柄までです（現在: {len(items)}銘柄）")

    return items
