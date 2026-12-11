#!/usr/bin/env bash
# b221 harness tests (no Databricks needed): rc46_walks.sh exit code on a failed submit, no hang under a pipe, walk_suite.prove without installs.jsonl.
set -u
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
mkdir -p "$T/w"; cp "$D"/walk_suite.py "$D"/install_sha.py "$T/w/" 2>/dev/null
out=$(cd "$T/w" && /usr/bin/python3.12 -I -c "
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
bash "$S" --check >"$T/o6" 2>&1 </dev/null; grep -q 'C06_APP https://inspire-c52fx-a23-customer-' "$T/o6" && ok "default C06_APP is a generated-App URL" || bad "default C06_APP is not a URL: $(tail -1 "$T/o6" | cut -c1-120)"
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
# 8 w3_ha26 (INS-AMR-34, REQ-765): no standalone `--only score` A26 plan on the fixture session 1796784887482771462 (matchResult.state=failed, 0 score boxes, p3_logs/a26.json 6/6 FAIL);
#    the match walk's A26 (accepts its own A25 run, asserts A26_REQ-765_score) is the score check, so ONLY=a26 submits nothing and ONLY=match still carries A26 without --only
printf '#!/bin/bash\necho "SUBMITTED run 1 args: $*"\n' >"$T/py_rec"; chmod +x "$T/py_rec"
ONLY=a26 PY="$T/py_rec" RUNIDS="$T/ids8" timeout 40 bash "$S" >"$T/o8" 2>&1 </dev/null
! grep -q 'only' "$T/ids8" && ! grep -q '1796784887482771462' "$T/ids8" "$T/o8" && ok "no standalone score plan on the failed fixture session" || bad "standalone a26 --only score plan still submitted on the failed fixture: $(cut -c1-160 "$T/ids8" | head -1)"
ONLY=match PY="$T/py_rec" RUNIDS="$T/ids9" timeout 40 bash "$S" >"$T/o9" 2>&1 </dev/null
grep -q '"id":"A26"' "$T/ids9" && ! grep -q '"only"\|--only' "$T/ids9" && ok "match walk still runs the full A26 (score assertion intact)" || bad "match walk lost the full A26 flow"
rm -f "$T"/py_* ; exit $fail
