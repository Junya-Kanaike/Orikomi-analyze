import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./orikomi.db")
DB_PATH = os.getenv("DB_PATH", os.path.join(os.path.dirname(__file__), "orikomi.db"))

YFINANCE_BATCH_SIZE = 30
TRADING_DAYS_OFFSET = 15
MAX_TICKERS = 500
MIN_TICKERS = 5
