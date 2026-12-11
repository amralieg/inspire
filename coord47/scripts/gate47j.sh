#!/usr/bin/env bash
# gate47j.sh (INS-AMR-34): the 47j gate in order: install -> seed -> 6 rc46 walks (suite runs docs c06 match c12) -> Find + Q-B checks -> PASS/FAIL summary. Exit non-zero at the first failing step; later steps are SKIPped.
# usage: gate47j.sh (--sha <sha> | GATE_SHA=<sha>) [--dry-run]   (--dry-run prints each step command; performs NO install, NO submit, NO databricks call)
# env: GATE_WAREHOUSE GATE_CATALOG GATE_TAG (REQUIRED, passed to the installer) INSPIRE_REPO (the inspire clone, default ~/workspace/inspire) GATE_SHA (REQUIRED: candidate SHA to install, the integ47k head; or --sha <sha>) GATE_APP (inspire-rc2g-uae) GATE_ASSETS_TAR (build) DBX_PROFILE (my-uae) INSTALL_PY (install_sha.py from state/c56-install-tool@42177cd467f2, tools/install/) PY GATE_LOG (per-run mktemp dir)
#      GATE_STUB_FAIL=<step,...> makes those steps fail (dry-run test hook; steps: install seed walks find qb)
# Q-B = the q5_B groups (reports/q5_B.md): c12 N02_openrun + C12a_cardassets, docs REQ-C47-CUJ-B-BUG-15, match A26_REQ-765_score must all be PASS in the walks' results. Find = find_walk.mjs --phase start --kind find (desktop:light), no FAIL rows.
set -uo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd); W="$ROOT/coord47/walk"; SC="$ROOT/coord47/scripts"
DRY=0; SHA=${GATE_SHA:-}
while [[ $# -gt 0 ]]; do case "$1" in --dry-run) DRY=1;; --sha) SHA=${2:-}; shift;; *) echo "unknown arg $1" >&2; exit 2;; esac; shift; done
[[ -n "$SHA" ]] || { echo "usage: gate47j.sh (--sha <sha> | GATE_SHA=<sha>) [--dry-run]   (candidate SHA is required, no default)" >&2; exit 2; }
[[ "$SHA" =~ ^[0-9a-f]{7,40}$ ]] || { echo "usage: SHA must be 7-40 lowercase hex chars, got '$SHA'" >&2; exit 2; }
APP=${GATE_APP:-inspire-rc2g-uae}; PROF=${DBX_PROFILE:-my-uae}; PY=${PY:-/usr/bin/python3.12}
WH=${GATE_WAREHOUSE:-}; CAT=${GATE_CATALOG:-}; TAG=${GATE_TAG:-}
for kv in WH:GATE_WAREHOUSE CAT:GATE_CATALOG TAG:GATE_TAG; do v=${kv%%:*}; [[ -n "${!v}" ]] || { echo "usage: ${kv#*:} is required (no default): the installer takes --warehouse --catalog --tag" >&2; exit 2; }; done
export INSPIRE_REPO=${INSPIRE_REPO:-$HOME/workspace/inspire}   # install_sha.py builds from this clone
[[ $DRY -eq 1 || -d "$INSPIRE_REPO/.git" ]] || { echo "REFUSE: INSPIRE_REPO $INSPIRE_REPO is not a git clone" >&2; exit 2; }
INSTALL_PY=${INSTALL_PY:-$ROOT/tools/install/install_sha.py}
L=${GATE_LOG:-$(mktemp -d /tmp/gate47j.XXXXXX)}; RES=(); FAILS=0
step() { # name, command string run by bash -c (dry-run: only printed)
  local n=$1 c=$2 rc=0
  [[ $FAILS -gt 0 ]] && { RES+=("SKIP $n (an earlier step failed)"); return 0; }   # abort on the FIRST failing step: later steps never run
  echo "STEP $n: $c"
  if [[ $DRY -eq 1 ]]; then [[ ",${GATE_STUB_FAIL:-}," == *",$n,"* ]] && rc=1
  else bash -c "$c" >"$L/$n.log" 2>&1 || rc=1; [[ ",${GATE_STUB_FAIL:-}," == *",$n,"* ]] && rc=1; fi
  [[ $rc -eq 0 ]] && RES+=("PASS $n") || { RES+=("FAIL $n (log $L/$n.log)"); FAILS=$((FAILS+1)); }
}
# the app URL comes from the app itself, once, and every later step reads it from GATE_APPURL; no URL or workspace id is committed
if [[ $DRY -eq 1 ]]; then GATE_APPURL=https://dry-run.invalid
else GATE_APPURL=$(databricks apps get "$APP" -p "$PROF" -o json 2>/dev/null | $PY -I -c 'import json,sys; print(json.load(sys.stdin).get("url",""))' 2>/dev/null || true)
  [[ "$GATE_APPURL" == https://* ]] || { echo "REFUSE: databricks apps get $APP returned no URL; nothing installed" >&2; exit 3; }; fi
export GATE_APPURL INSTALLS_JSONL=$L/installs.jsonl   # one installs record file for the installer and walk_suite's proof
export DATABRICKS_PROFILE=$PROF DBX_PROFILE=$PROF   # install_sha.py reads DATABRICKS_PROFILE, rc46_walks.sh reads DBX_PROFILE
step install "$PY -I $INSTALL_PY $SHA --app $APP --assets-tar ${GATE_ASSETS_TAR:-build} --warehouse $WH --catalog $CAT --tag $TAG"
# walks: C06_APP defaults to the gate app URL (rc46_walks.sh default is the c52fx customer app, so the C06 phone flips never showed); a caller-set C06_APP wins
# seed: the harness seed path (upg_seed.mjs --phase discover as the walk SP); the finished Discover session/run go to $L/seed.env for the walks
step seed "$PY -I $W/gate47j_collect.py seed $L --profile $PROF"
step walks "unset ONLY; export RC_SHA=$SHA C06_APP=\${C06_APP:-\$GATE_APPURL}; set -a; . $L/seed.env; set +a; RUNIDS=$L/runids.txt bash $SC/rc46_walks.sh && $PY -I $W/gate47j_collect.py walks $L $L/runids.txt --profile $PROF"
step find "$PY -I $W/gate47j_collect.py find $L --profile $PROF"
step qb "$PY -I $W/gate47j_collect.py require $L c12:N02_openrun c12:C12a_cardassets docs:REQ-C47-CUJ-B-BUG-15 match:A26_REQ-765_score"
echo "== gate47j summary (sha $SHA app $APP logs $L) =="; printf '%s\n' "${RES[@]}"
[[ $FAILS -eq 0 ]] && { echo "GATE PASS"; exit 0; } || { echo "GATE FAIL ($FAILS step(s))"; exit 1; }
