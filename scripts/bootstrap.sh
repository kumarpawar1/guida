#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/assemble.py
bash scripts/build-web.sh
npm ci --prefix mcp --ignore-scripts --no-fund --no-audit
python3 -m venv .venv
.venv/bin/pip install -r tests/requirements.txt
node mcp/tools/prepare.cjs
npm run build --prefix mcp
bash scripts/start-preview.sh
