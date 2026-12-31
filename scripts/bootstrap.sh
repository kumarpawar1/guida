#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/cloud-runtime.sh
guida_node24
case "${1:-preview}" in
  preview)
    # No package-manager, SDK or browser downloads on container creation.
    python3 scripts/assemble.py
    bash scripts/build-web.sh
    bash scripts/start-preview.sh
    ;;
  mcp)
    npm ci --prefix mcp --ignore-scripts --no-fund --no-audit
    # Refresh the shared source-derived inputs.
    # A full assembly replaces outputs; run the explicit mode when no other build is active.
    python3 scripts/assemble.py
    bash scripts/build-web.sh
    npm run prepare:data --prefix mcp
    npm run build --prefix mcp
    npm test --prefix mcp
    ;;
  tests)
    python3 -m venv .venv
    .venv/bin/pip install -r tests/requirements.txt
    npm ci --prefix sync/worker --ignore-scripts --no-fund --no-audit
    printf '%s\n' 'Dependencies ready. Install Playwright browsers only when needed: .venv/bin/python -m playwright install chromium --only-shell'
    ;;
  android-setup)
    # Explicit, optional download. The ordinary cloud startup and CI do not use this route.
    if ! guida_android_env; then
      if ! command -v apt-get >/dev/null || ! command -v sudo >/dev/null; then
        printf '%s\n' 'Install JDK 17 from your distribution before rerunning android-setup.' >&2
        exit 1
      fi
      sudo apt-get update
      sudo apt-get install -y --no-install-recommends openjdk-17-jdk-headless
      guida_android_env
    fi
    GUIDA_REQUIRE_LOCAL_SDK=1 bash scripts/sdk.sh
    printf '%s\n' 'Android dependencies ready. Run bash scripts/bootstrap.sh android to build and verify.'
    ;;
  android)
    guida_android_env
    # Do not silently use a different SDK or Gradle supplied by the base image.
    if [[ ! -x "$GRADLE_BASE/gradle-8.13/bin/gradle" || ! -x "$ANDROID_HOME/build-tools/36.0.0/apksigner" || ! -f "$ANDROID_HOME/platforms/android-36/android.jar" ]]; then
      printf '%s\n' 'Run bash scripts/bootstrap.sh android-setup first, or use the existing GitHub Actions build.' >&2
      exit 1
    fi
    python3 scripts/assemble.py
    bash scripts/build-web.sh
    bash scripts/test-android.sh
    ;;
  *)
    printf '%s\n' 'Usage: bash scripts/bootstrap.sh {preview|mcp|tests|android-setup|android}' >&2
    exit 2
    ;;
esac
