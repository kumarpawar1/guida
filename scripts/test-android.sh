#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../android"
test -f app/src/main/assets/data/bank.json
classes=$(mktemp -d)
trap 'rm -rf "$classes"' EXIT
javac -encoding UTF-8 -d "$classes" app/src/main/java/org/guida/patenteb/LessonTarget.java tests/LessonTargetTest.java app/src/main/java/org/guida/patenteb/PilotPolicy.java tests/PilotPolicyTest.java
java -cp "$classes" org.guida.patenteb.PilotPolicyTest
node tests/native-sync.cjs
node tests/sync-pilot.cjs
python3 - <<'PY' | java -cp "$classes" org.guida.patenteb.LessonTargetTest
import json
for row in json.load(open('app/src/main/assets/data/videos.json')):
 for t,it,en in row['chapters']:print(row['id'],t,row['duration'],sep='\t')
PY
gradle --no-daemon --max-workers=3 :app:testDebugUnitTest :app:lintDebug :app:assembleDebug :app:assembleRelease :app:bundleRelease
tools="$ANDROID_HOME/build-tools/36.0.0"
apk=app/build/outputs/apk/debug/app-debug.apk
"$tools/apksigner" verify --verbose --print-certs "$apk"
"$tools/zipalign" -c -P 16 4 "$apk"
"$tools/aapt" dump badging "$apk" >build/badging.txt
grep -q "package: name='org.guida.patenteb.community' versionCode='13' versionName='5.0.1'" build/badging.txt
for standard in "$apk" app/build/outputs/apk/release/app-release-unsigned.apk; do
  "$tools/aapt" dump permissions "$standard" >build/standard-permissions.txt
  ! grep -q 'android.permission.INTERNET' build/standard-permissions.txt
done
python3 - <<'PY'
from pathlib import Path
from zipfile import ZipFile
with ZipFile('app/build/outputs/apk/debug/app-debug.apk') as apk,ZipFile('app/build/outputs/bundle/release/app-release.aab') as bundle:
 assert apk.testzip() is bundle.testzip() is None
 for f in Path("app/src/main/assets").rglob("*"):
  if f.is_file():
   name=str(f.relative_to("app/src/main"))
   assert apk.read(name)==f.read_bytes()==bundle.read('base/'+name),name
print("PASS complete APK and AAB asset parity")
PY

# Build an isolated, never-deployed synthetic pilot using an inert hostname.
# Separate pilot application ID; no production endpoint/key or release artifact.
gradle --no-daemon --max-workers=3 -PguidaSyncEndpoint=https://synthetic.invalid.workers.dev :app:assemblePilot
pilot=app/build/outputs/apk/pilot/app-pilot.apk
"$tools/apksigner" verify "$pilot"
"$tools/aapt" dump permissions "$pilot" >build/pilot-permissions.txt
grep -q 'android.permission.INTERNET' build/pilot-permissions.txt
"$tools/aapt" dump badging "$pilot" >build/pilot-badging.txt
grep -q "package: name='org.guida.patenteb.community.pilot' versionCode='13' versionName='5.0.1'" build/pilot-badging.txt
