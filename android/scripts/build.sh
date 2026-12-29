#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
: "${SDK:?Set ANDROID_HOME to the location of your Android SDK}"
TOOLS="$SDK/build-tools/36.0.0"
PLATFORM="$SDK/platforms/android-36/android.jar"
OUT="$PWD/build/manual"
SRC="app/src/main"
mkdir -p "$OUT"
TEMP="$(mktemp -d "$OUT/rebuild.XXXXXX")"
trap 'rm -rf "$TEMP"' EXIT
mkdir -p "$TEMP"/{classes,dex,gen}
export LC_ALL=C.UTF-8
sed 's/<manifest /<manifest package="org.guida.patenteb" /' "$SRC/AndroidManifest.xml" > "$TEMP/AndroidManifest.xml"
"$TOOLS/aapt2" compile --dir "$SRC/res" -o "$TEMP/res.zip"
"$TOOLS/aapt2" link -I "$PLATFORM" --manifest "$TEMP/AndroidManifest.xml" \
   --min-sdk-version 28 --target-sdk-version 36 --version-code 13 --version-name 5.0.1 --rename-manifest-package org.guida.patenteb.community \
   -A "$SRC/assets" --java "$TEMP/gen" -o "$TEMP/Guida.apk" "$TEMP/res.zip"
mapfile -t sources < <(find "$TEMP/gen" "$SRC/java" -name '*.java' -print)
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -encoding UTF-8 \
   -bootclasspath "$PLATFORM:$TOOLS/core-lambda-stubs.jar" -d "$TEMP/classes" "${sources[@]}"
mapfile -t classes < <(find "$TEMP/classes" -name '*.class' -print)
"$TOOLS/d8" --release --min-api 28 --lib "$PLATFORM" --output "$TEMP/dex" "${classes[@]}"
(cd "$TEMP/dex" && zip -q -0 "$TEMP/Guida.apk" classes*.dex)
"$TOOLS/zipalign" -f -P 16 4 "$TEMP/Guida.apk" "$OUT/Guida-unsigned.apk"
if [[ -n "${GUIDA_KEYSTORE:-}" ]]; then
 : "${GUIDA_PASSWORD_FILE:?Specify a private file containing your keystore password}"
 "$TOOLS/apksigner" sign --ks "$GUIDA_KEYSTORE" --ks-key-alias "${GUIDA_ALIAS:-guida}" \
    --ks-pass "file:$GUIDA_PASSWORD_FILE" \
    --v4-signing-enabled false --out "$OUT/Guida.apk" "$OUT/Guida-unsigned.apk"
 "$TOOLS/apksigner" verify --verbose --print-certs "$OUT/Guida.apk"
 "$TOOLS/zipalign" -c -P 16 4 "$OUT/Guida.apk"
 echo "Signed and verified $OUT/Guida.apk"
else
 echo "Unsigned build at $OUT/Guida-unsigned.apk. Sign before installation."
fi
