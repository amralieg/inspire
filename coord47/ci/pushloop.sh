#!/usr/bin/env bash
# c49: push state/coord47 whenever it is ahead of origin. On a dbgit rate limit, wait exactly the "retry in Ns" it names, then retry.
cd ~/workspace/inspire-ops || exit 1
STOP=${PUSHLOOP_STOP:-$HOME/c49/pushloop.stop}
while [ ! -f "$STOP" ]; do
  ahead=$(git rev-list --count origin/state/coord47..state/coord47 2>/dev/null || echo 0)
  if [ "$ahead" -gt 0 ]; then
    out=$(git push -q origin state/coord47 2>&1)
    if echo "$out" | grep -q dbgit; then
      n=$(echo "$out" | grep -oE 'retry in [0-9]+(sec|min)' | head -1); s=$(echo "$n" | grep -oE '[0-9]+'); echo "$n" | grep -q min && s=$((s*60))
      echo "$(date -u +%H:%MZ) rate-limited ($ahead ahead), $n"; sleep $(( ${s:-30} + 2 )); continue
    elif echo "$out" | grep -qiE 'rejected|error|fatal'; then echo "$(date -u +%H:%MZ) push error: $(echo "$out" | tail -1)"
    else git fetch -q origin state/coord47 2>/dev/null; echo "$(date -u +%H:%MZ) pushed $ahead"; fi
  fi
  sleep 60
done
