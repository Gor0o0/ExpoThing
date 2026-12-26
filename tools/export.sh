#!/bin/bash
set -eu
mkdir -p out
godot --headless --path project --export-release Linux "$PWD/out/Windwood.x86_64" >linux.log 2>&1 || { tail -20 linux.log; exit 1; }
godot --headless --path project --export-release Android "$PWD/out/Windwood-unsigned.apk" >android.log 2>&1 || { tail -25 android.log; exit 1; }
bt="${ANDROID_HOME}/build-tools/36.1.0"
"$bt/zipalign" -f -P 16 4 out/Windwood-unsigned.apk out/Windwood-aligned.apk
"$bt/apksigner" sign --ks "${WIND_KEY}" --ks-pass env:WIND_PASS --out out/Windwood.apk out/Windwood-aligned.apk
"$bt/apksigner" verify --verbose --print-certs out/Windwood.apk
"$bt/zipalign" -c -P 16 4 out/Windwood.apk
"$bt/aapt" dump badging out/Windwood.apk | grep -E '^package:|sdkVersion|targetSdkVersion|native-code|application-label:'
