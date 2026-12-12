#!/usr/bin/env bash
# b221 harness tests (no Databricks needed): rc46_walks.sh exit code on a failed submit, no hang under a pipe, walk_suite.prove without installs.jsonl.
set -u
export GATE_APPURL=${GATE_APPURL:-https://inspire-harness-test.example.invalid}
D=$(cd "$(dirname "$0")" && pwd); S="$D/../scripts/rc46_walks.sh"; T=$(mktemp -d /tmp/rc46_ht.XXXXXX); fail=0
ok() { echo "PASS $1"; }; bad() { echo "FAIL $1"; fail=1; }
# stub interpreter: walk_suite.py never prints SUBMITTED (fails), others print nothing
printf '#!/bin/bash\nsleep 25\n' >"$T/py_slow"; chmod +x "$T/py_slow"
# 1 a failed submit must give a non-zero exit
SUBMIT_WAIT=2 ONLY=suite PY="$T/py_slow" RUNIDS="$T/ids1" timeout 100 bash "$S" >"$T/o1" 2>&1 </dev/null; rc=$?
[[ $rc -eq 1 ]] && ok "failed submit exits non-zero (rc=$rc)" || bad "failed submit exits 0 ($(tail -1 "$T/o1"))"
# 2 a successful suite submit must not hang a pipe reader while walk_suite.py keeps polling
printf '#!/bin/bash\necho "SUBMITTED run 1 results /x"\nsleep 25\n' >"$T/py_ok"; chmod +x "$T/py_ok"
s=$(date +%s); ONLY=suite PY="$T/py_ok" RUNIDS="$T/ids2" timeout 40 bash "$S" 2>&1 </dev/null | tail -1 >/dev/null; e=$(( $(date +%s) - s ))
[[ $e -lt 15 ]] && ok "pipe to tail returns in ${e}s" || bad "pipe to tail hung ${e}s"
# 3 prove() with no installs.jsonl returns RED, not FileNotFoundError
mkdir -p "$T/w"; cp "$D"/walk_suite.py "$D"/../../tools/install/install_sha.py "$T/w/" 2>/dev/null
out=$(cd "$T/w" && WALK_WS=/tmp/walk_ws_unused /usr/bin/python3.12 -I -c "
import sys;sys.path.insert(0,'.')
import walk_suite,install_sha
install_sha.walk_token=lambda:'t'; install_sha.served_state=lambda a,t:({'envSkipsSetupWizard':True,'frontendBuild':{'jsBundle':'x.js'}},['x.js'])
print(walk_suite.prove('https://a','abc')[0])" 2>&1 | tail -1)
[[ "$out" == "False" ]] && ok "prove without installs.jsonl is RED (False)" || bad "prove without installs.jsonl: $out"
# 4 runs walk: RUN-3 waits for a finished row's saved cost; RUN-4 closes a leftover pane (static check; the live proof is the re-walk)
R="$D/runs/runs_walk.mjs"
grep -q 'const opener = await openFinishedPane' "$R" && grep -q 'data-run-saved-cost.*waitFor' "$R" && ok "RUN-3 opens a finished row and waits for the cost" || bad "RUN-3 races the saved-cost fetch"
grep -A2 "'RUN-4'" "$R" | grep -q ensurePaneClosed && ok "RUN-4 closes a leftover pane first" || bad "RUN-4 can be blocked by an open pane"
# 7 the runs walk stage must carry every relative import of runs_walk.mjs (b331: runs_helpers.mjs was missing, ERR_MODULE_NOT_FOUND on the live run)
for imp in $(grep -o "from '\./[^']*'" "$D/runs/runs_walk.mjs" | sed "s/from '\.\///;s/'//"); do [[ "$imp" == walklib.mjs ]] && continue; grep -q "runs/$imp" "$S" && ok "runs stage copies $imp" || bad "runs stage lacks $imp (ERR_MODULE_NOT_FOUND live)"; done
# 5 C06_APP must be a URL (a bare name crashed cujc_appcore.mjs with ERR_INVALID_URL, b227); the default must be a generated-App URL
C06_APP=c52fx-a23-customer bash "$S" --check >"$T/o5" 2>&1 </dev/null; rc=$?
[[ $rc -ne 0 ]] && ok "bare-name C06_APP is refused (rc=$rc)" || bad "bare-name C06_APP passes preflight"
bash "$S" --check >"$T/o6" 2>&1 </dev/null; grep -q "C06_APP $GATE_APPURL" "$T/o6" && ok "default C06_APP is the gate app URL" || bad "default C06_APP is not a URL: $(tail -1 "$T/o6" | cut -c1-120)"
# 6 REQ-130/REQ-425 (b234): the start walk can add a row filter and a use-case label; the gateway mode is read from the workspace setting
J="$D/journey.mjs"
grep -q "a.filters" "$J" && grep -q "data-use-case-label-text" "$J" && grep -q "Review does not show the row filter" "$J" && ok "journey start walk fills a row filter and label and checks Review" || bad "journey start walk cannot add filters/label (REQ-130)"
grep -q "getByRole('radio', { name: /^Set filters by hand/ })" "$J" && ok "journey clicks Set filters by hand as a radio (b246)" || bad "journey looks for Set filters by hand as a button; it is a radio (b246)"
grep -q 'Checking access' "$D/journey_mvp.mjs" && ok "MVP walk waits for the access check to end (b246)" || bad "MVP walk breaks on the disabled Checking access button (b246)"
grep -q 'Your filters \\(' "$J" && ! grep -q "data-scope-condition\\]').count()" "$J" && ok "journey counts filters from the dialog text Your filters (N) (b263)" || bad "journey counts [data-scope-condition] chips, reads 0 on the installed build (b263)"
grep -q "waitForFunction(() => /Your filters" "$J" && ok "journey waits for the Your filters list to render (b263)" || bad "journey reads the Filters step before the list renders (b263)"
G="$D/gateway_mode.py"; mkdir -p "$T/fakebin"; printf '#!/bin/sh\necho "{\\"effective_boolean_val\\":{\\"value\\":$FAKE_ENFORCED}}"\n' >"$T/fakebin/databricks"; chmod +x "$T/fakebin/databricks"
PATH="$T/fakebin:$PATH" FAKE_ENFORCED=true python3 "$G" x >/dev/null 2>&1; r1=$?; PATH="$T/fakebin:$PATH" FAKE_ENFORCED=false python3 "$G" x >/dev/null 2>&1; r2=$?
[[ -f "$G" && $r1 -eq 0 && $r2 -eq 10 ]] && ok "gateway_mode.py: enforced=0, legacy=10" || bad "gateway_mode.py exits $r1/$r2 (want 0/10)"
# 8 H1 (hh1): the runs walk gets its own finished fixture (--run/--own/--delete-run) from RUNS_RUN/RUNS_OWN/RUNS_DELETE_RUN; without them it stays read-only (recorded p3 cell: run=null gave RUN-1 AMBER, RUN-2 NOT-RUN, RUN-4 AMBER)
printf '#!/bin/bash\necho "$@" >"$ARGLOG"\necho "SUBMITTED run 1 results /x"\n' >"$T/py_rec"; chmod +x "$T/py_rec"
echo '{"runs":[]}' >"$T/empty_runs.json"; ARGLOG="$T/a_ro" RUNS_LIST_JSON="$T/empty_runs.json" ONLY=runs PY="$T/py_rec" RUNIDS="$T/ids8" bash "$S" >/dev/null 2>&1 </dev/null
! grep -qE -- '--(run|own|delete-run)' "$T/a_ro" 2>/dev/null && grep -q runs_walk.mjs "$T/a_ro" && ok "runs walk without fixture env stays read-only (no --run/--own/--delete-run)" || bad "runs walk read-only default broken: $(cat "$T/a_ro" 2>&1 | cut -c1-160)"
ARGLOG="$T/a_fx" RUNS_RUN=111 RUNS_OWN=111,222 RUNS_DELETE_RUN=333 ONLY=runs PY="$T/py_rec" RUNIDS="$T/ids9" bash "$S" >/dev/null 2>&1 </dev/null
grep -q -- '-- --run 111 --own 111,222 --delete-run 333' "$T/a_fx" 2>/dev/null && ok "runs walk gets --run/--own/--delete-run from RUNS_* env" || bad "runs walk ignores the fixture env: $(cat "$T/a_fx" 2>&1 | cut -c1-160)"
RUNS_RUN=898140906151986 bash "$S" --check >"$T/o10" 2>&1 </dev/null; rc=$?
[[ $rc -eq 3 ]] && ok "fixture c52fx_C plan is refused as RUNS_RUN (rc=$rc)" || bad "c52fx_C plan accepted as RUNS_RUN (rc=$rc)"

# 8 H2 (D-C57-04, b394 finding 8): C06_header centres in the free region between logo and avatar ONLY with edges measured in the live walk (cujc_appcore). No walk has recorded edges, so the recorded p3 c06 cells (cx, vw) keep the viewport verdict (AMBER, basis viewport); synthetic edges are never evidence. Tolerance 40 px.
C="$D/cuj_c"
grep -q "centreVerdict(g)" "$C/cujc_appcore.mjs" && ! grep -q "g.vw / 2);" "$C/cujc_appcore.mjs" && ok "C06_header uses centreVerdict" || bad "C06_header still measures against the viewport centre"
cat >"$T/hc.mjs" <<EOF
import { centreVerdict, CENTRE_TOL_PX } from '$C/header_centre.mjs';
const cells = [['desktop',594,1440],['wide',1214,2560],['laptop',594,1280],['phone',58,390]];
let bad = 0;
for (const [n, cx, vw] of cells) { const v = centreVerdict({ cx, vw }); if (v.rag !== 'AMBER' || v.basis !== 'viewport') { bad++; console.log('recorded cell without measured edges must stay AMBER on the viewport', n, v.rag, v.basis); } }
const m = centreVerdict({ cx: 594, vw: 1440, freeL: 168, freeR: 1020, measured: true }); if (m.rag !== 'PASS' || m.basis !== 'free-region') { bad++; console.log('measured edges: centred title must PASS on the free region', m.rag, m.basis); }
const w = centreVerdict({ cx: 694, vw: 1440, freeL: 168, freeR: 1020, measured: true }); if (w.rag !== 'AMBER') { bad++; console.log('off-centre title in the free region must stay AMBER', w.detail); }
const u = centreVerdict({ cx: 594, vw: 1440, freeL: 168, freeR: 1020 }); if (u.basis !== 'viewport') { bad++; console.log('edges not flagged measured must be ignored', u.basis); }
if (CENTRE_TOL_PX !== 40) { bad++; console.log('tolerance changed'); }
process.exit(bad ? 1 : 0);
EOF
node "$T/hc.mjs" >"$T/o8" 2>&1 && ok "unmeasured cells keep the viewport verdict; measured edges use the free region; tolerance 40" || bad "C06_header cells: $(head -3 "$T/o8" | tr '\n' ' ' | cut -c1-200)"
# 8 hc12 (INS-AMR-34): N02_openrun must reach the fixture session when it is not among the 5 listed runs (deep link #/build/<session>), and cujc_appassets must use that helper
A="$D/cuj_c/cujc_appassets.mjs"; OT="${OPENRUN_TEST:-$D/cuj_c/openrun.test.mjs}"
grep -q "openRunOfSession(page, session, APP, settle)" "$A" && ok "N02 uses openRunOfSession" || bad "N02 has its own 5-button loop (no deep link)"
node "$OT" >"$T/o8" 2>&1; rc=$?; [[ $rc -eq 0 ]] && ok "N02 reaches a session outside the 5 listed runs ($(tail -1 "$T/o8" | cut -c1-90))" || bad "N02 cannot reach a session outside the 5 listed runs ($(tail -1 "$T/o8" | cut -c1-90))"
# 8 w3_ha26 (INS-AMR-34, REQ-765): no standalone `--only score` A26 plan on the fixture session 1796784887482771462 (matchResult.state=failed, 0 score boxes, p3_logs/a26.json 6/6 FAIL);
#    the match walk's A26 (accepts its own A25 run, asserts A26_REQ-765_score) is the score check, so ONLY=a26 submits nothing and ONLY=match still carries A26 without --only
printf '#!/bin/bash\necho "SUBMITTED run 1 args: $*"\n' >"$T/py_rec26"; chmod +x "$T/py_rec26"
ONLY=a26 PY="$T/py_rec26" RUNIDS="$T/ids_a26" timeout 40 bash "$S" >"$T/o_a26" 2>&1 </dev/null
! grep -q 'only' "$T/ids_a26" && ! grep -q '1796784887482771462' "$T/ids_a26" "$T/o_a26" && ok "no standalone score plan on the failed fixture session" || bad "standalone a26 --only score plan still submitted on the failed fixture: $(cut -c1-160 "$T/ids_a26" | head -1)"
ONLY=match PY="$T/py_rec26" RUNIDS="$T/ids_m26" timeout 40 bash "$S" >"$T/o_m26" 2>&1 </dev/null
grep -q '"id":"A26"' "$T/ids_m26" && ! grep -q '"only"\|--only' "$T/ids_m26" && ok "match walk still runs the full A26 (score assertion intact)" || bad "match walk lost the full A26 flow"
# 9 V2 (D-C56-03): RUNS_RUN unset = newest SUCCESS Inspire run (JOB_RUN "go/inspire - ...") from the recorded jobs list-runs; the c52fx_C plan is never picked
RL="$D/runs/runs_list_recorded.json"; NEWEST=$(python3 -I -c 'import json,sys;r=[x for x in json.load(open(sys.argv[1]))["runs"] if x["state"]["result_state"]=="SUCCESS" and x["run_name"].startswith("go/inspire - ")];print(max(r,key=lambda x:x["start_time"])["run_id"])' "$RL")
ARGLOG="$T/a_pick" RUNS_LIST_JSON="$RL" ONLY=runs PY="$T/py_rec" RUNIDS="$T/ids11" bash "$S" >"$T/o11" 2>&1 </dev/null
grep -q -- "-- --run $NEWEST --own $NEWEST" "$T/a_pick" 2>/dev/null && grep -q "auto-picked.* $NEWEST" "$T/o11" && ok "runs walk auto-picks the newest SUCCESS Inspire run ($NEWEST) when RUNS_RUN is unset" || bad "runs walk did not pick the newest SUCCESS Inspire run: $(cat "$T/a_pick" 2>&1 | cut -c1-160)"
python3 -I -c 'import json,sys;d=json.load(open(sys.argv[1]));d["runs"].insert(0,{"run_id":898140906151986,"run_name":"go/inspire - synthetic fixture plan","run_type":"JOB_RUN","start_time":9999999999999,"state":{"result_state":"SUCCESS"}});json.dump(d,open(sys.argv[2],"w"))' "$RL" "$T/fx_runs.json"
ARGLOG="$T/a_pickfx" RUNS_LIST_JSON="$T/fx_runs.json" ONLY=runs PY="$T/py_rec" RUNIDS="$T/ids12" bash "$S" >/dev/null 2>&1 </dev/null
grep -q -- "--run $NEWEST" "$T/a_pickfx" 2>/dev/null && ! grep -q 898140906151986 "$T/a_pickfx" && ok "auto-pick skips the c52fx_C plan even when it is the newest SUCCESS run" || bad "auto-pick took the c52fx_C plan: $(cut -c1-160 "$T/a_pickfx" 2>&1)"
ARGLOG="$T/a_keep" RUNS_RUN=111 RUNS_LIST_JSON="$RL" ONLY=runs PY="$T/py_rec" RUNIDS="$T/ids13" bash "$S" >/dev/null 2>&1 </dev/null
grep -q -- '-- --run 111' "$T/a_keep" 2>/dev/null && ! grep -q "$NEWEST" "$T/a_keep" && ok "an explicit RUNS_RUN is never overridden by the pick" || bad "explicit RUNS_RUN overridden: $(cut -c1-160 "$T/a_keep" 2>&1)"
# 10 V5 (INS-AMR-34): no fixed shared /tmp path: a concurrent writer on the old shared suite log must not turn a failed submit into rc=0, and the default RUNIDS is per run
( for _ in $(seq 30); do echo "SUBMITTED run 1 concurrent writer" >>/tmp/c53_rc46_suite.log; sleep 0.2; done ) >/dev/null 2>&1 </dev/null & WP=$!
SUBMIT_WAIT=2 ONLY=suite PY="$T/py_slow" RUNIDS="$T/ids14" timeout 100 bash "$S" >"$T/o14" 2>&1 </dev/null; rc=$?; wait $WP 2>/dev/null
[[ $rc -eq 1 ]] && ok "failed submit exits non-zero under a concurrent writer on the old shared log (rc=$rc)" || bad "concurrent writer on /tmp/c53_rc46_suite.log made a failed submit exit $rc"
r1=$(SUBMIT_WAIT=1 ONLY=suite PY="$T/py_slow" bash "$S" 2>&1 </dev/null | grep -oE 'run ids in [^ ]*|\(see [^)]*\)'); r2=$(SUBMIT_WAIT=1 ONLY=suite PY="$T/py_slow" bash "$S" 2>&1 </dev/null | grep -oE 'run ids in [^ ]*|\(see [^)]*\)')
[[ -n "$r1" && "$r1" != "$r2" && "$r1" != *c53_rc46_runids.txt* ]] && ok "default RUNIDS is per run (mktemp)" || bad "default RUNIDS is a shared fixed path ($r1 / $r2)"
# 8 D-C63-7: c12 is submitted first and alone; nothing that creates runs is submitted until the c12 job run is over (N02 needs the fixture among the 5 newest runs)
{ export T; mkdir -p "$T/o8bin"; printf '#!/bin/bash\necho "submit $*" >>"$T/o8log"\necho "SUBMITTED {\\"run_id\\": 4242, \\"out\\": \\"/x\\"}"\n' >"$T/o8py"
  printf '#!/bin/bash\necho "get-run $3" >>"$T/o8log"\necho "{\\"state\\":{\\"life_cycle_state\\":\\"TERMINATED\\"}}"\n' >"$T/o8bin/databricks"; chmod +x "$T/o8py" "$T/o8bin/databricks"; : >"$T/o8log"
  PATH="$T/o8bin:$PATH" ONLY=docs,c12 PY="$T/o8py" RUNIDS="$T/ids8" C12_POLL=1 timeout 60 bash "$S" >"$T/o8" 2>&1 </dev/null
  a=$(grep -n 'cujc_appassets' "$T/o8log" | head -1 | cut -d: -f1); g=$(grep -n 'get-run 4242' "$T/o8log" | head -1 | cut -d: -f1); b=$(grep -n 'cov_walk_docs' "$T/o8log" | head -1 | cut -d: -f1)
  [[ -n "$a" && -n "$g" && -n "$b" && $a -lt $g && $g -lt $b ]] && ok "c12 is submitted and finished before docs is submitted ($a<$g<$b)" || bad "c12 not ordered before docs (c12=$a wait=$g docs=$b)"; }
# 9 gate5: a slow seed build was still filling when L02 judged the card, and the 5400 s job limit would end the walk first; L02 waits (bounded) for the build to end, the seed build job gets a longer limit
{ TL="$D/cuj_c/cujc_buildlife_testlane.mjs"; GC="$D/gate47j_collect.py"
  grep -q "waitStatus(ctx, ended, Number(a.l02wait || 45))" "$TL" && ok "L02 waits for the build to end before judging the card" || bad "L02 judges the card without waiting for the build"
  grep -q 'timeout=10800' "$GC" && grep -q '"--timeout", str(timeout)' "$GC" && ok "seed build job has a 10800 s limit" || bad "seed build job keeps the 5400 s default"; }
rm -f "$T"/py_* ; exit $fail
