#!/bin/bash
cd "$(dirname "$0")"

echo "=== City Service Request Dashboard ==="
echo ""

echo "[1/2] Installing Python dependencies..."
pip install -r backend/requirements.txt --quiet

echo ""
echo "[2/2] Starting backend server on http://localhost:5000..."
echo ""
echo "Open frontend/index.html in your browser to use the app."
echo "Press Ctrl+C to stop."
echo ""

python3 backend/app.py
