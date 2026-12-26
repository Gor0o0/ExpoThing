#!/bin/bash
set -eu
root=$(pwd)
base=$(mktemp -d)
export XDG_DATA_HOME="$base/h"
args=(--max-fps 30 --script "$root/tools/pair.gd" --)
if [[ "${1:-}" == "visual" ]];then
 bash tools/display.sh "${args[@]}" host "$base/pin" "$root/captures" >pair-host.log 2>&1 &
else
 godot --headless --path project "${args[@]}" host "$base/pin" "$root/captures" >pair-host.log 2>&1 &
fi
host=$!
for i in {1..110};do test -s "$base/pin" && break; sleep 0.1;done
XDG_DATA_HOME="$base/g" godot --headless --path project "${args[@]}" guest "$base/pin" >pair-guest.log 2>&1 &
guest=$!
wait "$guest";wait "$host"
grep 'SYNC OK' pair-*.log
