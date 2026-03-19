#!/bin/bash
# 織り込み度合い判断システム 起動スクリプト
# バックエンド（8000）とフロントエンド（3000）を同時起動

cd "$(dirname "$0")"

echo "=== バックエンド起動 (http://localhost:8000) ==="
cd backend
python3 -m uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!

echo "=== フロントエンド起動 (http://localhost:3000) ==="
cd ../frontend
npm run dev &
FRONTEND_PID=$!

echo ""
echo "アプリURL: http://localhost:3000"
echo "API docs: http://localhost:8000/docs"
echo ""
echo "停止するには Ctrl+C を押してください"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
