#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
source scripts/cloud-runtime.sh
guida_node24
mkdir -p out
if [[ -f web/dist/sw.js ]] && ! curl -fsS http://127.0.0.1:4173/data/edition.json >/dev/null 2>&1; then
 nohup python3 scripts/serve.py --watch >out/preview.log 2>&1 </dev/null &
fi
