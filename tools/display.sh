#!/bin/bash
set -eu
export DISPLAY=127.0.0.1:83 LIBGL_ALWAYS_SOFTWARE=1 XAUTHORITY=$(mktemp)
xauth -f "$XAUTHORITY" add "$DISPLAY" . "$(openssl rand -hex 16)"
"${XVFB:-$(command -v Xvfb || echo /tmp/wind-sdk/x/usr/bin/Xvfb)}" :83 -screen 0 1440x810x24 -listen tcp -nolisten unix -nolisten local -auth "$XAUTHORITY" -noreset >/tmp/xwind.log 2>&1 &
sv=$!
trap 'kill "$sv" 2>/dev/null || true; unlink "$XAUTHORITY"' EXIT
sleep .55
if [[ -n "${WIND_BINARY:-}" ]];then "$WIND_BINARY" --audio-driver Dummy "$@";else godot --path project --audio-driver Dummy "$@";fi
