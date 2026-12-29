#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
set -eu
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
TOOLS="$SDK/build-tools/36.0.0"
PLATFORM="$SDK/platforms/android-36/android.jar"
OUT="$PWD/build/manual"
mkdir -p "$OUT"
TEMP="$(mktemp -d "$OUT/check.XXXXXX")"
trap 'rm -rf "$TEMP"' EXIT
mkdir -p "$TEMP"/{classes,dex}
"$TOOLS/aapt2" link -I "$PLATFORM" --manifest tests/AndroidManifest.xml \
   --min-sdk-version 28 --target-sdk-version 36 --version-code 12 --version-name 5.0.0 -o "$TEMP/tests.apk"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -encoding UTF-8 \
   -bootclasspath "$PLATFORM:$TOOLS/core-lambda-stubs.jar" -d "$TEMP/classes" tests/GuidaSmoke.java
mapfile -t classes < <(find "$TEMP/classes" -name '*.class' -print)
"$TOOLS/d8" --release --min-api 28 --lib "$PLATFORM" --output "$TEMP/dex" "${classes[@]}"
(cd "$TEMP/dex" && zip -q -0 "$TEMP/tests.apk" classes*.dex)
"$TOOLS/zipalign" -f -P 16 4 "$TEMP/tests.apk" "$TEMP/aligned.apk"
"$TOOLS/apksigner" sign --ks "$GUIDA_KEYSTORE" --ks-key-alias "${GUIDA_ALIAS:-guida}" \
    --ks-pass "file:$GUIDA_PASSWORD_FILE" --v4-signing-enabled false \
    --out "$OUT/Guida-tests.apk" "$TEMP/aligned.apk"
"$TOOLS/apksigner" verify "$OUT/Guida-tests.apk"
