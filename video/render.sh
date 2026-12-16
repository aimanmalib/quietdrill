#!/usr/bin/env bash
# Renders video/index.html away from this machine. Run it after `node video/facts.mjs` and after the video kit has made
# index.html; then the video kit sets the loudness and writes video/demo.mp4 and video/JANA.json.
#   FAR="<command that runs a folder on another machine>" bash video/render.sh <raw.mp4>          the whole film
#   FAR=... STILLS=0,3.5,17 bash video/render.sh <folder>                                          single pictures to look at
set -euo pipefail
: "${FAR:?set FAR to the command that runs a folder on another machine}"
here="$(cd "$(dirname "$0")" && pwd)"
out="$1"
box="$(mktemp -d)"
trap 'rm -rf "$box"' EXIT
mkdir -p "$box/in/work/suara"
cp "$here/index.html" "$here/hyperframes.json" "$box/in/"
cp -r "$here/assets" "$box/in/"
cp "$here"/work/suara/*.mp3 "$box/in/work/suara/"
hf="npx --yes hyperframes@${HF_VERSION:-0.9.52}"
if [ -n "${STILLS:-}" ]; then
  job="$hf snapshot --at $STILLS > \$KELUAR/log 2>&1; tail -5 \$KELUAR/log; cp .hyperframes/artifacts/snapshots/*/* \$KELUAR/"
else
  job="$hf render --output \$KELUAR/raw.mp4 --crf 18 > \$KELUAR/log 2>&1; tail -5 \$KELUAR/log"
fi
$FAR --dari "$box/in" --ke "$box/out" -- "export HYPERFRAMES_NO_TELEMETRY=1; npx --yes playwright@1.56 install-deps chromium >/dev/null 2>&1; $job"
if [ -n "${STILLS:-}" ]; then mkdir -p "$out" && cp "$box"/out/*.png "$box"/out/*.jpg "$out/"; else cp "$box/out/raw.mp4" "$out"; fi
