#!/usr/bin/env bash
# Drive the live site with a real screen reader: Orca + Firefox on a throwaway X display.
# Keys only (Tab, Enter, Esc, F5), sent with xdotool. Prints every "SPEECH OUTPUT:" line
# Orca logged, grouped by section, between "=== ORCA BEGIN ===" and "=== ORCA END ===".
# Meant for a disposable Ubuntu/Debian machine with sudo (it installs packages).
#   bash scripts/orca/run.sh            # site = https://quietdrill.aimanmalib.com
#   SITE=http://localhost:3001 bash scripts/orca/run.sh
set -euo pipefail

SITE="${SITE:-https://quietdrill.aimanmalib.com}"
PAUSE="${PAUSE:-1.5}"          # seconds to let Orca speak after each key
MAX_TABS="${MAX_TABS:-40}"     # give up looking for a control after this many Tab presses

if [ "${1:-}" != "--inner" ]; then
  if ! command -v orca >/dev/null || ! command -v Xvfb >/dev/null || ! command -v xdotool >/dev/null || ! command -v openbox >/dev/null || ! command -v pulseaudio >/dev/null; then
    sudo apt-get update -qq >&2
    sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends \
      orca xvfb xdotool openbox dbus-x11 pulseaudio at-spi2-core dconf-gsettings-backend dconf-cli \
      speech-dispatcher speech-dispatcher-espeak-ng espeak-ng fonts-dejavu-core >&2
  fi
  command -v firefox >/dev/null || command -v firefox-esr >/dev/null || \
    sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq firefox-esr >&2
  exec dbus-run-session -- bash "$0" --inner
fi

WORK="$(mktemp -d)"
PIDS=()
report() {
  echo "$(lines) End" >> "$MARKS"
  echo "=== ORCA BEGIN ==="
  echo "site: $SITE"
  echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "orca: $(orca --version 2>/dev/null | head -1)"
  echo "firefox: $("${FF:-firefox}" --version 2>/dev/null | head -1)"
  local prev_n=0 prev_name="" n name
  while read -r n name; do
    if [ -n "$prev_name" ]; then
      echo "--- $prev_name"
      sed -n "$(( prev_n + 1 )),${n}p" "$LOG" | grep -a 'SPEECH OUTPUT:' || true
    fi
    prev_n="$n"; prev_name="$name"
  done < "$MARKS"
  echo "=== ORCA END ==="
  if [ -n "${KELUAR:-}" ] && [ -d "${KELUAR:-}" ]; then cp "$LOG" "$KELUAR/orca-debug.log"; fi
}
cleanup() {
  local rc=$?
  [ -f "$LOG" ] && report || true
  for p in "${PIDS[@]}"; do kill "$p" 2>/dev/null || true; done
  rm -rf "$WORK"
  exit "$rc"
}
trap cleanup EXIT

LOG="$WORK/orca.log"
lines() { if [ -f "$LOG" ]; then wc -l < "$LOG" | tr -d ' '; else echo 0; fi; }
MARKS="$WORK/marks"
: > "$MARKS"

export DISPLAY=:99
Xvfb :99 -screen 0 1280x900x24 -nolisten tcp >/dev/null 2>&1 &
PIDS+=($!)
for _ in $(seq 50); do xdpyinfo >/dev/null 2>&1 && break; xdotool getmouselocation >/dev/null 2>&1 && break; sleep 0.2; done

openbox >/dev/null 2>&1 &
PIDS+=($!)

export GNOME_ACCESSIBILITY=1 GTK_MODULES=gail:atk-bridge MOZ_ENABLE_WAYLAND=0 NO_AT_BRIDGE=0
for l in /usr/libexec/at-spi-bus-launcher /usr/lib/at-spi2-core/at-spi-bus-launcher; do
  [ -x "$l" ] && { "$l" --launch-immediately >/dev/null 2>&1 & PIDS+=($!); break; }
done
# Speech needs somewhere to go: a silent sink. Without it Orca blocks on its second phrase.
pulseaudio -n --daemonize=no --exit-idle-time=-1 \
  --load=module-native-protocol-unix --load="module-null-sink sink_name=silent" \
  --load="module-always-sink" >/dev/null 2>&1 &
PIDS+=($!)
sleep 1
pactl set-default-sink silent 2>/dev/null || true
gsettings set org.gnome.desktop.a11y.applications screen-reader-enabled true 2>/dev/null || true
sleep 1

orca --version >&2 || true
python3 "$(dirname "$0")/orca-line-log.py" "$(command -v orca)" --replace --debug-file="$LOG" >/dev/null 2>&1 &
PIDS+=($!)
for _ in $(seq 60); do [ -s "$LOG" ] && break; sleep 0.5; done
sleep 3

FF="$(command -v firefox || command -v firefox-esr)"
"$FF" --version >&2 || true
mkdir -p "$WORK/profile"
cat > "$WORK/profile/user.js" <<'PREFS'
user_pref("accessibility.force_disabled", -1);
user_pref("browser.shell.checkDefaultBrowser", false);
user_pref("browser.aboutwelcome.enabled", false);
user_pref("browser.startup.homepage_override.mstone", "ignore");
user_pref("startup.homepage_welcome_url", "");
user_pref("datareporting.policy.dataSubmissionEnabled", false);
user_pref("toolkit.telemetry.reportingpolicy.firstRun", false);
user_pref("browser.tabs.warnOnClose", false);
user_pref("datareporting.policy.firstRunURL", "");
user_pref("browser.startup.page", 0);
user_pref("browser.sessionstore.resume_from_crash", false);
user_pref("media.autoplay.default", 0);
PREFS
"$FF" --no-remote --new-instance --profile "$WORK/profile" "$SITE/" >/dev/null 2>&1 &
PIDS+=($!)

WIN=""
for _ in $(seq 90); do
  WIN="$(xdotool search --onlyvisible --class firefox 2>/dev/null | tail -1 || true)"
  [ -n "$WIN" ] && break
  sleep 1
done
[ -n "$WIN" ] || { echo "orca/run.sh: Firefox window never appeared" >&2; exit 1; }
sleep 3
xdotool windowactivate --sync "$WIN" 2>/dev/null || xdotool windowfocus "$WIN"

mark() { echo "$(lines) $1" >> "$MARKS"; }
said_since() { tail -n +"$(( $1 + 1 ))" "$LOG" | grep -a 'SPEECH OUTPUT:' || true; }
key() { xdotool key --clearmodifiers "$1"; sleep "$PAUSE"; }

# Wait until Orca has said something matching $1 (up to $2 seconds), counting from line $3.
wait_for() {
  local want="$1" limit="${2:-30}" from="${3:-0}"
  for _ in $(seq "$limit"); do
    said_since "$from" | grep -aEiq "$want" && return 0
    sleep 1
  done
  echo "orca/run.sh: Orca never said /$want/" >&2
  return 1
}

# Press Tab until Orca names a control matching $1.
tab_to() {
  local want="$1" n from
  for n in $(seq "$MAX_TABS"); do
    from="$(lines)"
    key Tab
    said_since "$from" | grep -aEiq "$want" && return 0
  done
  echo "orca/run.sh: no control matching /$want/ after $MAX_TABS Tab presses" >&2
  return 1
}

# 1. The first screen, as Orca reads it on load.
echo "0 First screen" >> "$MARKS"
wait_for "Page has" 60 0 || true
sleep 3

# 2. A run stopped with one key: Start, Next twice, then Esc.
mark "Start"
tab_to "Start the drill"
key Return
sleep 2
for i in 1 2; do
  mark "Step $i"
  tab_to "^.*Next" ; key Return
done
mark "Step 3, then Esc"
sleep 2
key Escape
sleep 2
mark "Stopped"
sleep 3

# 3. A full run: reload, Start, Next through every step, Finish, Make my plan.
key F5
sleep 6
mark "Start again"
tab_to "Start the drill"
key Return
sleep 2
step=1
while [ "$step" -le 12 ]; do
  mark "Full run, step $step"
  from="$(lines)"
  tab_to "Next|Finish"
  if said_since "$from" | grep -aEiq "Finish"; then
    key Return
    break
  fi
  key Return
  step=$((step + 1))
done
mark "After the drill"
sleep 3
tab_to "Make my plan"
key Return
sleep 6
mark "My plan page"
for _ in 1 2 3 4 5 6 7 8; do key Tab; done
echo "orca/run.sh: done" >&2
