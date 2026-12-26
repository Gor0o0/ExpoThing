#!/bin/bash
set -eu
dest="${1:-captures/touch}"
mkdir -p "$dest" out
export XDG_DATA_HOME=$(mktemp -d)
bash tools/display.sh --resolution 844x390 --fixed-fps 20 --script "$PWD/tools/touch.gd" -- "$PWD/$dest" >touch.log 2>&1
if grep -E "ERROR|FAIL" touch.log;then exit 1;fi
ffmpeg -loglevel error -y -framerate 20 -i "$dest/%04d.png" -an -c:v libx264 -preset fast -crf 21 -pix_fmt yuv420p -movflags +faststart out/Windwood-Duet.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,duration:format=size out/Windwood-Duet.mp4