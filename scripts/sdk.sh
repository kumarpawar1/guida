#!/usr/bin/env bash
# Linux x86_64. Gradle and the Android tools are downloaded from the vendors.
set -euo pipefail
export ANDROID_HOME=${ANDROID_HOME:-"$HOME/.android-sdk"}
dest=${GRADLE_BASE:-/opt/gradle}
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
cd "$stage"
mkdir -p "$dest" "$ANDROID_HOME"
if [[ ! -x "$dest/gradle-8.13/bin/gradle" ]]; then
 curl -fsSL --retry 3 https://services.gradle.org/distributions/gradle-8.13-bin.zip -o gradle.zip
 echo '20f1b1176237254a6fc204d8434196fa11a4cfb387567519c61556e8710aed78  gradle.zip' | sha256sum -c -
 unzip -qo gradle.zip -d "$dest"
fi
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
if ! command -v sdkmanager >/dev/null 2>&1 || [[ "${GUIDA_REQUIRE_LOCAL_SDK:-0}" == 1 && ! -x "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" ]]; then
 mkdir -p "$ANDROID_HOME/cmdline-tools"
 curl -fsSL --retry 3 https://dl.google.com/android/repository/commandlinetools-linux-17093898_latest.zip -o cli.zip
 echo '004febf4fc1c08a429c3a8bb9811ce5b48c69652  cli.zip' | sha1sum -c -
 unzip -q cli.zip
 mv cmdline-tools "$ANDROID_HOME/cmdline-tools/latest"
fi
# sdkmanager prompts on a new machine. Use the vendor's exact public archive digests
# for a non-interactive Linux build without accepting any account-level agreements.
for item in "build-tools_r36_linux.zip b0b6376977657e8ad9b969bacf4093601da2c6fb android-16 build-tools/36.0.0" \
            "platform-36_r02.zip 2c1a80dd4d9f7d0e6dd336ec603d9b5c55a6f576 android-36 platforms/android-36" \
            "platform-tools_r37.0.4-linux.zip ea47cb02c83c6194957d618fe62c3d68bccd7f38 platform-tools platform-tools"; do
 read -r file sum src target <<< "$item"
 [[ -d "$ANDROID_HOME/$target" ]] && continue
 curl -fsSL --retry 3 "https://dl.google.com/android/repository/$file" -o "$file"
 echo "$sum  $file"|sha1sum -c -
 unzip -qo "$file"
 mkdir -p "$ANDROID_HOME/$(dirname "$target")"
 mv "$src" "$ANDROID_HOME/$target"
done
if [[ -n "${GITHUB_PATH:-}" ]];then
 printf '%s\n' "$dest/gradle-8.13/bin" "$ANDROID_HOME/cmdline-tools/latest/bin" "$ANDROID_HOME/build-tools/36.0.0" "$ANDROID_HOME/platform-tools" >> "$GITHUB_PATH"
fi
