#!/bin/bash
set -e
root="$PWD"
cd reference254/expo-wind
EXPO_NO_TELEMETRY=1 CI=1 ./node_modules/.bin/expo serve --port 37643 >"$root/original-server.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
cd "$root"
for i in {1..80};do if curl -fs http://127.0.0.1:37643/ >/dev/null;then break;fi;sleep .2;done
python3 tools/original.py
