#!/usr/bin/env bash
# WS-CUJ-A walk gate (coordinator 49, 2026-12-08): at most N CUJ-A walk jobs on the App at once (N in $G/slots,
# set by the CUJ-A lead; 0 = frozen), started at least 120 s apart, first come first served (ticket queue in $G/q).
# Every CUJ-A agent submits walks ONLY through this wrapper:
#   bash coord47/walk/cuj_a/walkslot.sh <script.mjs> --label c47a_<CUJ> -- --cuj <CUJ> [args]
# It waits for its turn and a free slot, then runs submit_walk.py in wait mode (holds the slot until the walk ends).
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); G=${CUJA_GATE_DIR:-$HOME/c49/cuj_a/gate}; mkdir -p "$G/q"
GAP=${CUJA_GAP:-120}
T="$G/q/$(date +%s%N)_$$"; : > "$T"; trap 'rm -f "$T"' EXIT
while :; do
  SLOTS=${CUJA_SLOTS:-$(cat "$G/slots" 2>/dev/null || echo 3)}
  for f in "$G"/q/*; do p=${f##*_}; kill -0 "$p" 2>/dev/null || rm -f "$f"; done   # drop tickets of dead waiters
  first=$(ls "$G/q" | sort | head -1)
  if [ "$first" = "$(basename "$T")" ]; then
    for i in $(seq 1 "$SLOTS"); do
      exec {fd}>"$G/slot$i"
      if flock -n "$fd"; then
        last=$(cat "$G/last_start" 2>/dev/null || echo 0); now=$(date +%s); wait=$(( last + GAP - now ))
        [ "$wait" -gt 0 ] && { echo "walkslot: slot $i, waiting ${wait}s for the 2-min gap"; sleep "$wait"; }
        date +%s > "$G/last_start"; rm -f "$T"
        echo "walkslot: slot $i start $(date -u +%H:%M:%SZ) $*"
        python3 "$HERE/submit_walk.py" "$@"; rc=$?
        flock -u "$fd"; exit $rc
      fi
      exec {fd}>&-
    done
  fi
  sleep 15
done
