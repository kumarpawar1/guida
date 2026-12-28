#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/pwa.py
cd web
for js in dist/*.js; do node --check "$js"; done
node scripts/licence.cjs
python3 scripts/package.py
