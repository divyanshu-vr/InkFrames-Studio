#!/usr/bin/env bash
# Final 2K render of the Diwali short + mux with the sound mix + frame-by-frame QA (skill step 10).
# usage: bash scripts/diwali_final.sh [crf]
set -euo pipefail
cd "/d/Coding/video recording"
export TEMP="D:/Coding/video recording/remotion-tmp" TMP="D:/Coding/video recording/remotion-tmp"
OUT=out/diwali/final; mkdir -p "$OUT"
CRF=${1:-16}
npx remotion render src/index.ts DiwaliShort "$OUT/video_raw.mp4" --codec h264 --crf "$CRF" --scale 1.3333333333333333 --gl=angle --concurrency=2 --timeout=240000
./.venv/Scripts/python.exe -I scripts/diwali_shots.py "$OUT/shots.json"
MIX=shorts/diwali/audio/mix.wav
ffmpeg -v error -y -i "$OUT/video_raw.mp4" -i "$MIX" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$OUT/diwali_final.mp4"
./.venv/Scripts/python.exe -I scripts/short_qa.py "$OUT/diwali_final.mp4" "$OUT/qa" "$OUT/shots.json"
echo "final: $OUT/diwali_final.mp4"
