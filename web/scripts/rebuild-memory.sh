#!/bin/bash
# SPDX-License-Identifier: AGPL-3.0-or-later
set -eu
cd "$(dirname "$0")/.."
dest=dist
test ! -d app/src/main/assets || dest=app/src/main/assets
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cp scripts/memory-entry.mjs "$work/"
npm install --prefix "$work" --ignore-scripts --no-fund --no-audit ts-fsrs@6.0.1 @open-spaced-repetition/srs-kit@1.0.1 esbuild@0.25.12
"$work/node_modules/.bin/esbuild" "$work/memory-entry.mjs" --bundle --platform=browser --target=es2020 --global-name=GuidaMemory --outfile="$dest/memory.js"
cp "$work/node_modules/ts-fsrs/LICENSE" "$dest/legal/FSRS.txt"
cp "$work/node_modules/@open-spaced-repetition/srs-kit/LICENSE" "$dest/legal/SRS-kit.txt"
