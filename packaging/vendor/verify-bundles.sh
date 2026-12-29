#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Verify compiled dependencies without modifying the shipped assets.
set -euo pipefail
cd "$(dirname "$0")"
root=$(cd ../.. && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
npm ci --ignore-scripts --no-audit --no-fund
node_modules/.bin/esbuild memory-entry.mjs --bundle --platform=browser --target=es2020 --global-name=GuidaMemory --outfile="$work/memory.js"
node_modules/.bin/esbuild pdf-entry.mjs --bundle --platform=browser --target=chrome80 --global-name=PDFLib --minify --outfile="$work/pdf-lib.js"
for asset in memory.js pdf-lib.js; do
  cmp "$work/$asset" "$root/shared/static/$asset"
  sha256sum "$work/$asset"
done
cmp node_modules/ts-fsrs/LICENSE "$root/shared/static/legal/FSRS.txt"
cmp node_modules/@open-spaced-repetition/srs-kit/LICENSE "$root/shared/static/legal/SRS-kit.txt"
echo 'PASS vendor bundles are byte-identical to shipped copies'
