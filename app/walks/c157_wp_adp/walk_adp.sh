#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LW="${LIVE_WALK:-$D/../../scripts/live_walk}"
APP=""; SHA=""; DRY=0; ONLY=""; RUN1=""
while [ $# -gt 0 ]; do case "$1" in
  --dry-run) DRY=1;; --app) APP="$2"; shift;; --sha) SHA="$2"; shift;; --row) ONLY="$2"; shift;; --run1) RUN1="$2"; shift;;
  *) echo "usage: walk_adp.sh [--dry-run] --app URL --sha SHA [--row REQ] [--run1 SESSION]" >&2; exit 2;; esac; shift; done
[ -f "$D/fixtures/params.env" ] && . "$D/fixtures/params.env"
ROWS="${ROWS_FILE:-$D/rows.txt}"
if [ "$DRY" = 0 ] && [ "$ONLY" = REQ-0859 ] && [ -z "$RUN1" ]; then echo "REQ-0859 needs --run1 <session of the first Discover started by c859a>" >&2; exit 2; fi
if [ "$DRY" = 0 ] && { [ -z "$APP" ] || [ -z "$SHA" ]; }; then echo "--app and --sha required" >&2; exit 2; fi
sub() { python3 "$LW/submit_walk.py" --profile "$PROFILE" --app "$APP" --base "$BASE" "$@"; }
cmds() { case "$1" in
  REQ-1197) echo "journey.mjs c1197a -- --phase start --tables $TABLES"; echo "mvp.mjs c1197b -- --session $SESSION --vp desktop"; echo "mvp.mjs c1197c -- --session $SESSION --vp laptop";;
  REQ-1601) echo "journey_docs.mjs c1601 -- --session $SESSION --read-only";;
  REQ-E2E-01) echo "journey.mjs e2e1 -- --phase start --tables $TABLES"; echo "journey.mjs e2e2 -- --phase review --session $SESSION --wait"; echo "journey_docs.mjs e2e3 -- --session $SESSION"; echo "mvp.mjs e2e4 -- --session $SESSION --vp desktop --outputs dashboard,alert";;
  REQ-0859) echo "journey.mjs c859a -- --phase start --tables $TABLES"; echo "journey.mjs c859b -- --phase start --tables $TABLES"; echo "walkdocsexport404.mjs c859c -- --session ${RUN1:-<run 1 session of c859a>}";;
  REQ-0870) echo "journey.mjs c870a -- --phase start --ttfuc --tables $TABLES"; echo "walk0870cards.mjs c870c -- --session $SESSION"; echo "walkdocsexport404.mjs c870b -- --session $SESSION";;
  REQ-1158) echo "journey.mjs c1158 -- --phase start --ttfuc --vp laptop --tables $TABLES";;
  REQ-1203) echo "lifecycle.mjs c1203 -- --tables $TABLES --database $DATABASE --warehouse $WAREHOUSE";;
  REQ-1298) echo "BLOCKED - no symptom or spec (V02, V03 undefined)";;
  REQ-1393) echo "journey.mjs c1393a -- --phase start --tables $TABLES"; echo "mvp.mjs c1393b -- --session $SESSION --vp desktop --outputs dashboard,alert"; echo "mvp.mjs c1393c -- --session $SESSION --vp laptop --no-start";;
  REQ-1577) echo "journey_docs.mjs c1577 -- --session $SESSION --single-only";;
  *) echo "BLOCKED unknown row";; esac; }
rc=0
while read -r r; do
  [ -n "$r" ] || continue; [ -z "$ONLY" ] || [ "$ONLY" = "$r" ] || continue
  echo "== $r (app=${APP:-<url>} sha=${SHA:-<sha>})"
  sed 's/^/   check: /' "$D/$r.md" | head -40
  cmds "$r" | while read -r s n rest; do
    case "$s" in BLOCKED) echo "   step: BLOCKED $n $rest";; *)
      if [ "$DRY" = 1 ]; then echo "   step: $s $n $rest"; else sub "$s" "$n" $rest || rc=1; fi;; esac
  done
done < "$ROWS"
exit $rc
