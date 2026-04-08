#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "Installing web dependencies..."
cd "$ROOT/apps/web"
npm install

echo "Creating Python venv for agent..."
cd "$ROOT/agent"
python3 -m venv .venv
# shellcheck disable=SC1091
source .venv/bin/activate
pip install -U pip
pip install -r requirements.txt

echo "Done. Next: cd agent && source .venv/bin/activate && uvicorn main:app --reload"
echo "     and: cd apps/web && npm run dev"
