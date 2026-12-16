#!/usr/bin/env bash
# Test gate: unit tests, type check, production build, browser tests (WebKit iPhone 13 + Chromium 1440, and Firefox for
# the drill and the sound).
# Runs the same on a developer machine and on CI. A test runner that reports zero tests, skipped tests or no summary
# line fails the gate, so a suite that silently did nothing cannot pass.
set -euo pipefail
cd "$(dirname "$0")/.."

step() { printf '\n== %s\n' "$*"; }

# UJIAN_KETAT (optional) = path of an external strict test wrapper. Without it, the checks below do the same job.
STRICT="${UJIAN_KETAT:-}"

run_tests() { # $1 = label, $2 = pattern of the summary line that proves tests ran, rest = command
  local label=$1 summary=$2 log line rc=0
  shift 2
  if [ -n "$STRICT" ] && [ -f "$STRICT" ]; then
    python3 -I "$STRICT" --label "$label" -- "$@"
    return
  fi
  log=$(mktemp)
  "$@" 2>&1 | tee "$log" || rc=$?
  line=$(grep -E "$summary" "$log" | tail -1 || true)
  local skipped=0
  grep -Eq '(^|[^0-9])[1-9][0-9]* skipped|skipped [1-9]' "$log" && skipped=1
  rm -f "$log"
  [ "$rc" -eq 0 ] || { echo "gate: $label failed (exit $rc)"; return "$rc"; }
  [ -n "$line" ] || { echo "gate: $label ran no tests"; return 3; }
  [ "$skipped" -eq 0 ] || { echo "gate: $label skipped some tests"; return 3; }
  echo "gate: $label ok: $line"
}

# scripts/evidence.mjs reads this line: the numbers below belong to this commit, and to nothing else.
printf 'gate: commit %s, %s uncommitted\n' "$(git rev-parse HEAD)" "$(git status --porcelain | wc -l | tr -d ' ')"

step "unit tests"
run_tests unit '(^|[^a-z])pass [1-9][0-9]*' npm test

step "type check"
npm run typecheck

step "production build"
npm run build

step "browser tests"
if [ -n "${CI:-}" ]; then npx playwright install --with-deps chromium webkit firefox; fi
run_tests browser '(^|[^0-9])[1-9][0-9]* passed' npx playwright test || {
  rc=$?
  # The CI machine is thrown away after the run, so print what the failing pages looked like.
  find test-results -name error-context.md 2>/dev/null | sort | head -5 | while read -r f; do
    printf '\n-- page at the failure: %s\n' "$f"
    head -c 4000 "$f"
  done
  exit "$rc"
}

printf '\ngate: all green\n'
