#!/usr/bin/env bash
# Records the clips away from this machine (a busy machine drops frames) and puts them in video/assets/.
#   FAR="<command that runs a folder on another machine>" bash video/record.sh [clip ...]
# FAR gets --dari <folder> --ke <folder> -- '<command>' and leaves what the command wrote to $KELUAR in the second folder.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${FAR:?set FAR to the command that runs a folder on another machine}"
box="$(mktemp -d)"
trap 'rm -rf "$box"' EXIT
git ls-files -co --exclude-standard package.json package-lock.json kit.config.json messages/en.json video/record.mjs video/clips.json | xargs cp --parents -t "$box"
$FAR --dari "$box" --ke "$box/out" -- "npm ci --no-audit --no-fund --ignore-scripts >/dev/null 2>&1 && npx playwright install --with-deps chromium >/dev/null 2>&1; SITE_VERSION=$(cat deploy/CURRENT_TAG) node video/record.mjs \$KELUAR $*"
mkdir -p video/assets
cp "$box"/out/*.{mp4,png,json} video/assets/ 2>/dev/null || true
ls -l video/assets
