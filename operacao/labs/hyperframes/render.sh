#!/bin/bash
# Renderiza projeto/ em MP4 vertical 1080x1920 30 fps. Uso: ./render.sh saida/teste.mp4 [draft|looks|delivery]
set -e
cd "$(dirname "$0")"
export DO_NOT_TRACK=1 HYPERFRAMES_NO_TELEMETRY=1 HYPERFRAMES_SKIP_SKILLS=1
OUT="${1:-saida/teste.mp4}"; Q="${2:-looks}"; mkdir -p "$(dirname "$OUT")"
npx --no-install hyperframes render projeto -o "$(realpath -m "$OUT")" -q "$Q" --quiet
ffprobe -v error -show_entries format=duration:stream=width,height -of compact "$OUT"
