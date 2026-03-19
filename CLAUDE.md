# 織り込み度合い判断システム

日本株のニュース・イベント織り込み度合いを、影響度ランキング × 株価リターンのSpearman相関で分析するWebツール。

## 起動方法

```bash
# バックエンド（ポート8000）
cd backend
python3 -m uvicorn main:app --reload --port 8000

# フロントエンド（ポート3000）
cd frontend
npm run dev
```

## 技術スタック
- **Backend**: FastAPI + SQLite + yfinance + scipy
- **Frontend**: Next.js 15 (App Router) + Tailwind CSS v4 + Recharts
- フロントエンドの `/api/*` リクエストは Next.js rewrites でバックエンド(8000)にプロキシされる

## 主要ディレクトリ
- `backend/services/correlation_engine.py` - 分析ロジックのコア
- `backend/services/price_fetcher.py` - yfinance連携（キャッシュ付き）
- `backend/services/csv_parser.py` - CSVパース・バリデーション
- `frontend/components/CorrelationChart.tsx` - 相関チャート（Recharts）
- `frontend/app/events/[id]/page.tsx` - イベント詳細・分析結果ページ

## CSV形式
```csv
ticker,impact_score,company_name
7203.T,95,トヨタ自動車
```
- `.T` 省略時は自動付与
- 5〜500銘柄、UTF-8/Shift-JIS自動検出
