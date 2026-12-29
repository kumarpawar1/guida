#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Test-only fallback for Guida's dependency-free Java Android shell.
# Gradle CI remains authoritative (lint, AAB, release signing and emulator).
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to the verified Android SDK directory}"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
src="$PWD/android/app/src/main"
mkdir -p "$stage/gen" "$stage/classes" "$stage/dex" out
python3 scripts/assemble.py
# Read all packaging/version values from the actual Gradle project.
mapfile -t config < <(python3 - <<'PY'
import re
from pathlib import Path
s=Path("android/app/build.gradle").read_text()
for k in ["applicationId","namespace","compileSdk","buildToolsVersion","minSdk","targetSdk","versionCode","versionName"]:
 m=re.search(r"^\s*"+k+r"\s+(?:['\"]([^'\"]+)['\"]|(\d+))\s*$",s,re.M)
 if not m: raise ValueError(k)
 print(m.group(1) or m.group(2))
PY
)
[[ ${#config[@]} == 8 ]]
app=${config[0]}; ns=${config[1]}; platform=${config[2]}
tools="$ANDROID_HOME/build-tools/${config[3]}"
jar="$ANDROID_HOME/platforms/android-$platform/android.jar"
min=${config[4]}; target=${config[5]}; code=${config[6]}; version=${config[7]}
# Gradle supplies the manifest package at build time; aapt2 requires it explicitly.
python3 - "$src/AndroidManifest.xml" "$stage/AndroidManifest.xml" "$app" <<'PY'
import sys
import xml.etree.ElementTree as ET
ET.register_namespace("android","http://schemas.android.com/apk/res/android")
tree=ET.parse(sys.argv[1])
tree.getroot().set("package",sys.argv[3])
tree.write(sys.argv[2],encoding="utf-8",xml_declaration=True)
PY
"$tools/aapt2" compile --dir "$src/res" -o "$stage/res.zip"
"$tools/aapt2" link -I "$jar" --manifest "$stage/AndroidManifest.xml" \
  --min-sdk-version "$min" --target-sdk-version "$target" --version-code "$code" \
  --version-name "$version" --debug-mode --custom-package "$ns" --java "$stage/gen" \
  -A "$src/assets" "$stage/res.zip" -o "$stage/unsigned.apk"
mapfile -d '' -t javafiles < <(find "$src/java" "$stage/gen" -name '*.java' -print0)
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$tools/core-lambda-stubs.jar:$jar" \
  -d "$stage/classes" "${javafiles[@]}"
jar cf "$stage/classes.jar" -C "$stage/classes" .
"$tools/d8" --debug --min-api "$min" --lib "$jar" --output "$stage/dex" "$stage/classes.jar"
python3 - "$stage" <<'PY'
import pathlib,sys,zipfile
p=pathlib.Path(sys.argv[1])
dex=list((p/"dex").glob("classes*.dex"))
assert dex
with zipfile.ZipFile(p/"unsigned.apk","a") as z:
 for f in dex:z.write(f,f.name,compress_type=zipfile.ZIP_STORED)
PY
"$tools/zipalign" -f -P 16 4 "$stage/unsigned.apk" "$stage/aligned.apk"
# Only a conventional LOCAL TEST identity. Never use a production keystore here.
key="${GUIDA_TEST_KEYSTORE:-$HOME/.android/debug.keystore}"
if [[ ! -f "$key" ]]; then
 mkdir -p "$(dirname "$key")"
 keytool -genkeypair -keystore "$key" -storepass android -keypass android \
    -alias androiddebugkey -dname "CN=Android Debug,O=Android,C=US" \
    -keyalg RSA -keysize 2048 -validity 10000 -storetype JKS
 chmod 600 "$key"
fi
apk="out/Guida-Community-$version-test.apk"
"$tools/apksigner" sign --ks "$key" --ks-key-alias androiddebugkey \
    --ks-pass pass:android --key-pass pass:android --out "$apk" "$stage/aligned.apk"
"$tools/apksigner" verify --verbose --print-certs "$apk"
"$tools/zipalign" -c -P 16 4 "$apk"
"$tools/aapt" dump badging "$apk" > "$stage/badging.txt"
grep -F "package: name='$app' versionCode='$code' versionName='$version'" "$stage/badging.txt"
grep -F "sdkVersion:'$min'" "$stage/badging.txt"
grep -F "targetSdkVersion:'$target'" "$stage/badging.txt"
grep -F "launchable-activity: name='$ns.MainActivity'" "$stage/badging.txt"
python3 - "$apk" "$src" <<'PY'
import pathlib,sys,zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
 assert z.testzip() is None
 assert z.read("classes.dex").startswith(b"dex\n")
 src=pathlib.Path(sys.argv[2])
 for f in (src/"assets").rglob("*"):
  if f.is_file(): assert z.read(str(f.relative_to(src)))==f.read_bytes(),f
print("PASS complete APK asset parity")
PY
echo "TEST APK (not a Gradle, AAB, lint or device test): $apk"
