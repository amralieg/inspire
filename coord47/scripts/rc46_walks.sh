#!/usr/bin/env bash
# rc46_walks.sh: submit the 6 RC walks for integ46 on App inspire-rc2g-uae (serverless on my-uae). NOT run by b187.
# Run only after integ46 is INSTALL-OK and live. Writes "<walk> <run_id> <results folder>" lines to $RUNIDS (default a per-run mktemp /tmp/c53_rc46_runids.XXXXXX.txt).
# usage: coord47/scripts/rc46_walks.sh [--check]    (--check: preflight only, submits nothing)
# Overridable env: SUITE_SESSION (finished Discover session), C06_APP (generated App, default inspire-c52fx-a23-customer URL), C12_SESSION, C12_USECASE, RUNS_RUN (finished own fixture plan id for RUN-1/2), RUNS_OWN (comma plan ids for RUN-4), RUNS_DELETE_RUN (own throwaway for RUN-2 delete-confirm), C06_SESSION, DOCS_SESSION, RUNIDS, ONLY (comma list of walk names)
# Guards: every submit_walk.py is checked for APP = inspire-rc2g-uae, email_notifications {}, webhook {} and max_retries 0 (absent, Jobs retried the serverless runs walk: 577540716683833 attempts 0 and 1);
# no arg may contain fixture c52fx_C (session 179688467751026902, plan 898140906151986), which must stay un-valued.
# Read-only except: match (A25 creates its own run and A26 accepts it, never c52fx_C). Suite runs WITHOUT --write. Runs walk WITHOUT --run/--own/--delete-run unless RUNS_RUN/RUNS_OWN/RUNS_DELETE_RUN are set (own fixture plan ids only; DECISION D-runs-fixture: archive/restore of that finished fixture run).
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd); W="$ROOT/coord47/walk"
APPURL=${GATE_APPURL:-}   # the gate derives it from `databricks apps get`; nothing is hard-coded
[[ "$APPURL" == https://* ]] || { echo "REFUSE: GATE_APPURL is empty (set it to the app URL)"; exit 5; }
SUITE_SESSION=${SUITE_SESSION:-179667240474257831}
C12_SESSION=${C12_SESSION:-1796864061800335154}
C12_USECASE=${C12_USECASE:-Merge Duplicate Customer Records}
C06_SESSION=${C06_SESSION:-1796864061800335154}
C06_APP=${C06_APP-$APPURL}   # generated App URL for the C06 walk (--app must be a URL); defaults to the gate app; set empty = error
DOCS_SESSION=${DOCS_SESSION:-1796677605411996227}
RUNIDS=${RUNIDS:-$(mktemp /tmp/c53_rc46_runids.XXXXXX.txt)}
FX_SESSION=179688467751026902; FX_PLAN=898140906151986
PY=${PY:-/usr/bin/python3.12}

for kv in C06_APP; do
  [[ -n "${!kv}" ]] || { echo "MISSING override: $kv is set but empty (needs a value; unset it to use the default)"; exit 5; }
done
RUNS_RUN=${RUNS_RUN:-}; RUNS_OWN=${RUNS_OWN:-}; RUNS_DELETE_RUN=${RUNS_DELETE_RUN:-}
# V2 (D-C56-03): RUNS_RUN unset = the newest SUCCESS Inspire run (app JOB_RUN named "go/inspire - ...") of the workspace, never the c52fx_C plan; RUNS_LIST_JSON = a recorded list-runs file (test hook)
pick_run() { if [[ -n "${RUNS_LIST_JSON:-}" ]]; then cat "$RUNS_LIST_JSON"; else databricks jobs list-runs -p "${DBX_PROFILE:-my-uae}" --run-type JOB_RUN --completed-only --limit 50 -o json 2>/dev/null; fi | python3 -I -c '
import json,sys
d=json.load(sys.stdin); rs=d if isinstance(d,list) else d.get("runs",[])
ok=[r for r in rs if (r.get("state") or {}).get("result_state")=="SUCCESS" and str(r.get("run_name","")).startswith("go/inspire - ") and str(r["run_id"])!=sys.argv[1]]
ok.sort(key=lambda r:r.get("start_time",0),reverse=True)
print(ok[0]["run_id"] if ok else "")' "$FX_PLAN" 2>/dev/null || true; }
if [[ -z "$RUNS_RUN" && "${1:-}" != "--check" ]] && [[ -z "${ONLY:-}" || ",$ONLY," == *",runs,"* ]]; then
  RUNS_RUN=$(pick_run); [[ -n "$RUNS_RUN" ]] && { RUNS_OWN=${RUNS_OWN:-$RUNS_RUN}; echo "RUNS_RUN auto-picked: newest SUCCESS Inspire run $RUNS_RUN"; }
fi
for v in "$SUITE_SESSION" "$C12_SESSION" "$C06_SESSION" "$DOCS_SESSION" "$RUNS_RUN" "$RUNS_DELETE_RUN" ${RUNS_OWN//,/ }; do
  [[ "$v" == "$FX_SESSION" || "$v" == "$FX_PLAN" ]] && { echo "REFUSE: fixture c52fx_C id $v passed as a session"; exit 3; }
done
for d in "" cuj_a cuj_c cov_docs; do
  f="$W/${d:+$d/}submit_walk.py"; [[ -f "$f" ]] || { echo "MISSING $f"; exit 4; }
  grep -q '^APP = ' "$f" || { echo "no APP default line in $f"; exit 4; }   # every submit passes --app "$APPURL" explicitly
  grep -q '"email_notifications": {}' "$f" && grep -q '"webhook_notifications": {}' "$f" || { echo "$f lacks empty email/webhook notifications"; exit 4; }
  grep -q '"max_retries": 0, "disable_auto_optimization": True' "$f" || { echo "$f lacks max_retries 0 + disable_auto_optimization (either absent = Jobs retries a serverless walk)"; exit 4; }
done
grep -q '"email_notifications": {}' "$W/walk_suite.py" && grep -q '"max_retries": 0, "disable_auto_optimization": True' "$W/walk_suite.py" || { echo "walk_suite.py notification/retry check failed"; exit 4; }
[[ "$C06_APP" == https://* ]] || { echo "C06_APP must be a generated-App URL, got: $C06_APP"; exit 6; }
echo "PREFLIGHT OK: app $APPURL, C06_APP $C06_APP, email {}, webhook {}, max_retries 0 + disable_auto_optimization, fixture c52fx_C not used"
[[ "${1:-}" == "--check" ]] && exit 0

: > "$RUNIDS"
want() { [[ -z "${ONLY:-}" || ",$ONLY," == *",$1,"* ]]; }
rec() { # name, output of a submit (SUBMITTED {json} or SUBMITTED run N results P)
  local line; line=$(grep -m1 '^SUBMITTED' | tr -d '\r')
  echo "$1 $line" | tee -a "$RUNIDS"
}
sub() { # name dir script label [args...]   ($W/dir/submit_walk.py, --no-wait)
  local name=$1 dir=$2 script=$3 label=$4; shift 4
  want "$name" || return 0
  (cd "$W/$dir" && $PY -I submit_walk.py "$script" --app "$APPURL" --label "$label" --no-wait -- "$@") | rec "$name"
}

# 0 C12 first, and alone (D-C63-7): N02 opens the fixture run from the 5 newest listed runs, and the walks below (runs throwaway, suite, docs, match) all create runs and push it out of that window.
# Submit c12, then wait until its job run is over before submitting anything else. C12_WAIT_MAX seconds (default 2400); C12_POLL seconds between looks (default 20).
sub c12 cuj_c cujc_appassets.mjs c53_c12 --cuj c12 --matrix --session "$C12_SESSION" --usecase "$C12_USECASE"
if want c12; then
  c12run=$(grep -m1 '^c12 ' "$RUNIDS" | grep -o '"run_id": [0-9]*' | grep -o '[0-9]*$' || true); t0=$SECONDS
  while [[ -n "$c12run" ]]; do
    st=$(databricks jobs get-run "$c12run" -p "${DBX_PROFILE:-my-uae}" -o json 2>/dev/null | python3 -I -c 'import json,sys; print((json.load(sys.stdin).get("state") or {}).get("life_cycle_state",""))' 2>/dev/null || true)
    [[ "$st" == TERMINATED || "$st" == SKIPPED || "$st" == INTERNAL_ERROR ]] && break
    (( SECONDS - t0 > ${C12_WAIT_MAX:-2400} )) && { echo "c12 run $c12run did not finish in ${C12_WAIT_MAX:-2400}s (state '$st'); not starting the run-creating walks"; exit 1; }
    sleep "${C12_POLL:-20}"
  done
fi
# 1 suite: smoke, matrix, start, review (read-only), docs (read-only); no --write; one serverless run with one task per walk
if want suite; then L=$(mktemp /tmp/c53_rc46_suite.XXXXXX.log)   # walk_suite.py has no --no-wait: it submits, then polls; run it detached and take its SUBMITTED line
  (cd "$W" && exec setsid $PY -I walk_suite.py --app "$APPURL" --session "$SUITE_SESSION" --sha "${RC_SHA:-}" --parallel 4 </dev/null >"$L" 2>&1 &) </dev/null >/dev/null 2>&1   # fully detached: no inherited stdout/stdin, so `| tail` returns
  for _ in $(seq "${SUBMIT_WAIT:-60}"); do grep -q '^SUBMITTED' "$L" && break; grep -q 'INSTALL PROOF RED' "$L" && break; sleep 2; done
  { grep -m1 '^SUBMITTED' "$L" || echo "SUBMITTED FAILED see $L"; } | rec suite; fi
# 2 runs six-cell: runs_walk.mjs staged with the cuj_a lib (as run_runs_walk.sh does); read-only unless RUNS_* set
if want runs; then S=$(mktemp -d /tmp/c53_runs_stage.XXXXXX); cp "$W"/cuj_a/{submit_walk.py,walk_job.py,walk_task.sh,walklib.mjs} "$W/runs/runs_walk.mjs" "$W/runs/runs_helpers.mjs" "$S/"
  RA=(); [[ -n "$RUNS_RUN" ]] && RA+=(--run "$RUNS_RUN"); [[ -n "$RUNS_OWN" ]] && RA+=(--own "$RUNS_OWN"); [[ -n "$RUNS_DELETE_RUN" ]] && RA+=(--delete-run "$RUNS_DELETE_RUN")
  (cd "$S" && $PY -I submit_walk.py runs_walk.mjs --app "$APPURL" --label c53runs --no-wait -- "${RA[@]}") | rec runs; fi
# 3 docs: generated-document bug rows (REQ-593f, 668, 664, BUG-05, BUG-15) on CUJ-B session
sub docs cov_docs cov_walk_docs.mjs c53_docs --session "$DOCS_SESSION"
# 4 C06 header/nav/tour/help on the generated App reached from the card (read-only, no --ours), six cells
sub c06 cuj_c cujc_appcore.mjs c53_c06 --cuj c06 --matrix --session "$C06_SESSION" --app "$C06_APP"
# (no standalone A26 score plan: the fixture session 1796784887482771462 had matchResult.state=failed, 0 score boxes (w3_ha26); the match walk's A26 asserts A26_REQ-765_score on its own accepted run)
# 6 Match: A25 starts its own Match run, A26 accepts it ({session} filled by batch.mjs); never touches c52fx_C
sub match cuj_a batch.mjs c53_match --plan '[{"id":"A25","script":"match.mjs","args":["--cuj","A25"]},{"id":"A26","script":"match.mjs","args":["--cuj","A26","--session","{session}"]}]'

if grep -q 'SUBMITTED FAILED' "$RUNIDS"; then echo "SUBMIT FAILED for: $(grep 'SUBMITTED FAILED' "$RUNIDS" | cut -d' ' -f1 | tr '\n' ' ')(see $RUNIDS)"; exit 1; fi
RESULTS_BASE="/Workspace/Users/$(databricks current-user me -p "${DBX_PROFILE:-my-uae}" -o json 2>/dev/null | python3 -I -c 'import json,sys; print(json.load(sys.stdin)["userName"])' 2>/dev/null || echo "<current-user>")/inspire_c47"
echo "run ids in $RUNIDS; results under $RESULTS_BASE/walks/<label>_<stamp>/; then run coord47/walk/notify_audit.py --fix"
