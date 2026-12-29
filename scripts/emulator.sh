#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# The test resets its synthetic plan. Never target a phone or an existing AVD.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted ]]
[[ -c /dev/kvm ]]
sudo setfacl -m "u:$(id -un):rw" /dev/kvm
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
export ANDROID_AVD_HOME="$RUNNER_TEMP/guida-avds"
mkdir "$ANDROID_AVD_HOME" "$RUNNER_TEMP/screens"
system='system-images;android-35;google_apis;x86_64'
sdkmanager --sdk_root="$ANDROID_HOME" --install "$system" 'emulator' </dev/null
printf 'no\n' | avdmanager create avd --name guida-ci --package "$system" --device pixel_6
adb start-server
[[ "$(adb devices | awk 'NR > 1 && NF {print $1}')" == "" ]]
emulator -avd guida-ci -port 5554 -gpu swiftshader_indirect -no-window -no-snapshot \
  -no-boot-anim -no-audio -no-metrics -memory 2048 -cores 2 >"$RUNNER_TEMP/emulator.log" 2>&1 &
emu=$!
trap 'kill "$emu" 2>/dev/null || true' EXIT
export ANDROID_SERIAL=emulator-5554
for attempt in $(seq 1 100); do
  if ! kill -0 "$emu" 2>/dev/null; then tail -60 "$RUNNER_TEMP/emulator.log"; exit 1; fi
  if [[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == 1 ]]; then break; fi
  sleep 3
done
echo "Android boot check"
[[ "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]]
[[ "$(adb emu avd name | head -n1 | tr -d '\r')" == guida-ci ]]
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
app=org.guida.patenteb.community
# Pin the first published file to independently test its signature and startup.
if [[ "$GITHUB_REPOSITORY" == kumarpawar1/guida ]]; then
  rc=Guida-Community-4.1.0-test.apk
  curl -fsSL --retry 2 "https://github.com/kumarpawar1/guida/releases/download/v4.1.0-rc.1/$rc" -o "$RUNNER_TEMP/$rc"
  echo "643322e731a42882e991797d05b9f2fbc372b19d8bd308e01429c49e267ca2a2  $RUNNER_TEMP/$rc" | sha256sum -c -
  adb install -t "$RUNNER_TEMP/$rc"
  adb shell am start -W -n "$app/org.guida.patenteb.MainActivity"
  for attempt in $(seq 1 20); do
    sleep 2
    adb shell uiautomator dump /sdcard/guida.xml >/dev/null || continue
    if adb exec-out cat /sdcard/guida.xml | grep -F 'Daily practice' >/dev/null; then break; fi
  done
  adb exec-out screencap -p >"$RUNNER_TEMP/screens/published.png"
  adb exec-out cat /sdcard/guida.xml | grep -F 'Daily practice' >/dev/null
  adb uninstall "$app"
fi
# A disposable test key signs both the test app and the instrumentation.
adb install -t android/build/manual/Guida-device.apk
adb install -t android/build/manual/Guida-tests.apk
for phase in smoke restore exam journey reopen visuals videos coach coachRestore; do
  adb shell am force-stop "$app"
  adb logcat -c
  timeout 180 adb shell am instrument -w -e phase "$phase" \
    org.guida.patenteb.tests/org.guida.patenteb.tests.GuidaSmoke | tee "$RUNNER_TEMP/result.txt"
  adb logcat -d -s GuidaSmoke AndroidRuntime
  grep -F "Guida $phase PASS" "$RUNNER_TEMP/result.txt"
done
