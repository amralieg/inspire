#!/usr/bin/env bash
set -uo pipefail
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
ROWS=${ROWS_FILE:-$HOME/g51/rows_c156uae.txt}
LW=${LIVE_WALK_DIR:-$(git -C "$HERE" rev-parse --show-toplevel 2>/dev/null)/app/scripts/live_walk}
[ -d "$LW" ] || LW=$HOME/c156/wk/c157-wpuae/app/scripts/live_walk
DRY=0; APP=""; SHA=""; ONLY=""
while [ $# -gt 0 ]; do case "$1" in
  --dry-run) DRY=1;; --app) APP=$2; shift;; --sha) SHA=$2; shift;; --row) ONLY=$2; shift;;
  *) echo "usage: walk_uae.sh [--dry-run] --app APP_URL --sha SHA [--row REQ-ID]" >&2; exit 2;; esac; shift; done
if [ $DRY = 0 ] && { [ -z "$APP" ] || [ -z "$SHA" ]; }; then echo "--app and --sha are required" >&2; exit 2; fi
APP=${APP:-https://app.invalid}; SHA=${SHA:-DRYRUN}
if [ $DRY = 1 ]; then : "${WALK_USER:=dry}"; export WALK_USER; for v in TABLES DB WAREHOUSE RESULT_TABLE SESSION UC UC2 UC_TITLE GENAPP MVP_APP DASH ALERT_ID; do eval "export WALK_$v=\${WALK_$v:-<$v>}"; done; fi
set -a; . "$HERE/fixtures/uae.env"; set +a
export SHA
declare -A DONE
RESDIR=${RESDIR:-$HERE/results}; mkdir -p "$RESDIR"
fail=0
while read -r req; do
  [ -z "$req" ] && continue
  [ -n "$ONLY" ] && [ "$ONLY" != "$req" ] && continue
  line=$(awk -F'\t' -v r="$req" '$1==r{print $2}' "$HERE/rows.tsv")
  echo "=== $req"
  [ -f "$HERE/$req.md" ] && grep -E '^[0-9]+\.' "$HERE/$req.md" | sed 's/^/  /'
  [ -z "$line" ] && { echo "  NO-WALK-DEFINED $req"; fail=1; continue; }
  IFS=';' read -ra JOBS <<< "$line"
  for j in "${JOBS[@]}"; do
    spec=${j%%|*}; targs=${j#*|}; script=${spec%%@*}; target=$APP
    [[ $spec == *@* ]] && target=$(eval echo "${spec#*@}")
    cmd=$(eval echo "$targs")
    miss=""; for v in $(echo "$spec $targs" | grep -oE '\$[A-Z_0-9]+' | tr -d '$'); do [ -z "${!v:-}" ] && miss="$miss $v"; done
    if [ $DRY = 0 ] && [ -n "$miss" ]; then echo "  SKIP $script: fixture unset:$miss"; fail=1; continue; fi
    key="$script $cmd"
    name="${req}_${script%.mjs}_$(echo "$cmd" | cksum | cut -d' ' -f1)"
    if [ $DRY = 1 ]; then [ -f "$LW/$script" ] || { echo "  MISSING $script"; fail=1; }; echo "  RUN $script on ${target} :: $cmd"; continue; fi
    [ -n "${DONE[$key]:-}" ] && { echo "  SHARED $script (run ${DONE[$key]})"; continue; }
    [ ! -f "$LW/$script" ] && { echo "  MISSING $script"; fail=1; continue; }
    if [ -z "$target" ]; then echo "  SKIP $script: target URL empty (set the fixture)"; fail=1; continue; fi
    out=$(cd "$LW" && python3 submit_walk.py --profile "$PROFILE" --app "$target" --base "$BASE" "$script" "$name" $cmd 2>&1 | tail -3)
    echo "  SUBMITTED $script :: $out"
    DONE[$key]=$name
    echo "$req	$script	$out" >> "$RESDIR/submitted.tsv"
  done
done < "$ROWS"
if [ $DRY = 1 ]; then
  for r in $(cat "$ROWS"); do grep -q "^$r	" "$HERE/rows.tsv" && [ -f "$HERE/$r.md" ] || { echo "DRY-FAIL $r"; fail=1; }; done
  echo "DRY-RUN rows=$(grep -c . "$ROWS") fail=$fail"
fi
exit $fail
