#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../out"
find . -maxdepth 1 -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
sha256sum --check SHA256SUMS
