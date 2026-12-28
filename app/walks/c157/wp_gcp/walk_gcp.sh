#!/usr/bin/env bash
set -u
D="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROWS="${ROWS:-$HOME/g51/rows_c156gcp.txt}"
LW="${LW:-$HOME/c156/wk/c157-wpgcp/app/scripts/live_walk}"
DRY=0; APP=""; SHA=""; ONLY=""
while [ $# -gt 0 ]; do case "$1" in
  --dry-run) DRY=1;; --app) APP="$2"; shift;; --sha) SHA="$2"; shift;; --row) ONLY="$2"; shift;;
  *) echo "usage: walk_gcp.sh [--dry-run] --app APP_URL --sha SHA [--row REQ]" >&2; exit 2;; esac; shift; done
if [ "$DRY" = 0 ] && { [ -z "$APP" ] || [ -z "$SHA" ]; }; then echo "--app and --sha required" >&2; exit 2; fi
[ -f "$D/fixtures/walk.env" ] && . "$D/fixtures/walk.env"
SUB="python3 $LW/submit_walk.py --profile $PROFILE --app ${APP:-APP_URL} --base ${BASE:-BASE} --grant-app-sp ${APP_SP:-APP_SP}"
J="--tables ${TABLES:-TABLES}"
cmds() { case "$1" in
 REQ-1164) echo "sql $D/fixtures/grants_1164.sql"; for v in desktop laptop; do echo "$SUB journey.mjs r1164_$v -- --phase start $J --unreadable ${TABLE_UNREADABLE:-TABLE_UNREADABLE} --vp $v"; done; echo "sql $D/fixtures/restore_1164.sql";;
 REQ-1389) echo "$SUB walk1389.mjs r1389 -- --session ${SESSION:-SESSION} --runs 3 --bar 3000";;
 REQ-AUD-09) echo "$SUB lifecycle.mjs raud09 -- $J --database ${FIX_CATALOG:-CAT}.${FIX_SCHEMA:-SCH} --warehouse ${WAREHOUSE:-WAREHOUSE}";;
 REQ-072) echo "$SUB matrix.mjs r072m -- --session ${SESSION:-SESSION} --cells ${CELLS:-CELLS}"; echo "$SUB walk634.mjs r072a -- --genapp ${GENAPP:-GENAPP}";;
 REQ-1139) echo "$SUB journey.mjs r1139 -- --phase start $J --ttfuc";;
 REQ-1165) echo "$SUB lifecycle.mjs r1165l -- $J --database ${FIX_CATALOG:-CAT}.${FIX_SCHEMA:-SCH} --warehouse ${WAREHOUSE:-WAREHOUSE} --build ${SHA:-SHA}"; echo "$SUB smoke.mjs r1165s";;
 REQ-1214) echo "$SUB walk527.mjs r1214 -- --genapp ${GENAPP:-GENAPP}";;
 REQ-1367) for v in desktop laptop; do echo "$SUB journey.mjs r1367_$v -- --phase review --session ${SESSION:-SESSION} --wait --vp $v"; done; echo "$SUB matrix.mjs r1367m -- --session ${SESSION:-SESSION} --cells ${CELLS:-CELLS}";;
 REQ-1409) echo "$SUB walkstartsync.mjs r1409s -- --phase start"; echo "$SUB journey.mjs r1409r -- --phase review --session ${SESSION:-SESSION} --wait"; echo "$SUB walk634.mjs r1409g -- --genie ${GENIE:-GENIE}";;
 *) return 1;; esac; }
rc=0
while read -r r; do
  [ -z "$r" ] && continue; [ -n "$ONLY" ] && [ "$ONLY" != "$r" ] && continue
  echo "=== $r (sha ${SHA:-unset})"; cat "$D/$r.md"
  if ! cmds "$r" >/dev/null; then echo "NO SCRIPT FOR $r"; rc=1; continue; fi
  cmds "$r" | while read -r c; do
    echo "  run: $c"
    [ "$DRY" = 1 ] && continue
    case "$c" in sql\ *) echo "  fixture step, run on $PROFILE: ${c#sql }";; *) eval "$c" || echo "  FAIL $r: $c";; esac
  done
done < "$ROWS"
exit $rc
