#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Source this file for the preinstalled Node 24 runtime and the optional Android toolchain.
guida_node24() {
  local candidate found=''
  if [[ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || true)" == 24 ]]; then
    return 0
  fi
  # The official Codespaces universal image installs multiple versions with NVM.
  # Select an existing binary, never download one during container startup.
  for candidate in "/usr/local/share/nvm"/versions/node/v24.*/bin/node "${NVM_DIR:-$HOME/.nvm}"/versions/node/v24.*/bin/node; do
    if [[ -x "$candidate" ]]; then
      found="$candidate"
    fi
  done
  if [[ -n "$found" ]]; then
    export PATH="${found%/node}:$PATH"
    [[ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || true)" == 24 ]] && return 0
  fi
  printf '%s\n' 'Guida needs Node 24. Select the installed Node 24 runtime or install it from the official Node.js distribution, then rerun the requested bootstrap mode.' >&2
  return 1
}
guida_android_env() {
  # Keep development tool downloads outside Git and its public archives.
  export ANDROID_HOME="$HOME/.local/share/guida-sdk/android"
  export GRADLE_BASE="$HOME/.local/share/guida-sdk/gradle"
  export PATH="$GRADLE_BASE/gradle-8.13/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/build-tools/36.0.0:$PATH"
  # Prefer a selected JDK 17; otherwise use the installed Debian/Ubuntu JDK
  # or an existing JDK 17 resolved from PATH.
  local jdk compiler
  if [[ -n "${JAVA_HOME:-}" && -x "$JAVA_HOME/bin/javac" && "$("${JAVA_HOME}/bin/javac" -version 2>&1)" == "javac 17"* ]]; then
    export PATH="$JAVA_HOME/bin:$PATH"
    return 0
  fi
  compiler="$(command -v javac || true)"
  if [[ -n "$compiler" && "$("$compiler" -version 2>&1)" == "javac 17"* ]]; then
    compiler="$(readlink -f "$compiler")"
    export JAVA_HOME="${compiler%/bin/javac}"
    export PATH="$JAVA_HOME/bin:$PATH"
    return 0
  fi
  for jdk in /usr/lib/jvm/java-17-openjdk-*; do
    if [[ -x "$jdk/bin/javac" && "$("$jdk/bin/javac" -version 2>&1)" == "javac 17"* ]]; then
      export JAVA_HOME="$jdk"
      export PATH="$JAVA_HOME/bin:$PATH"
      return 0
    fi
  done
  printf '%s\n' 'JDK 17 is required. Run the explicit android-setup mode to install the distribution package.' >&2
  return 1
}
