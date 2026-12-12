#!/usr/bin/env bash
# gate47j.sh --dry-run tests (INS-AMR-34, w3_v7): no Databricks needed. A dry run performs no install and no submit, prints each step command, and exits non-zero when a step is stubbed to fail.
set -u
D=$(cd "$(dirname "$0")" && pwd); G="$D/../scripts/gate47j.sh"; T=$(mktemp -d /tmp/gate47j_t.XXXXXX); fail=0
ok() { echo "PASS $1"; }; bad() { echo "FAIL $1"; fail=1; }
export GATE_WAREHOUSE=wh_x GATE_CATALOG=cat_x GATE_TAG=v0.0.0-t   # the installer args are required (X5 finding 4)
[[ -f "$G" ]] || { bad "gate47j.sh exists"; exit 1; }
# fake databricks/python on PATH record any call: a dry run must make none
mkdir -p "$T/bin"; printf '#!/bin/sh\necho "$0 $@" >>%s/calls\n' "$T" >"$T/bin/databricks"; chmod +x "$T/bin/databricks"
GATE_SHA=03ab448f3e94 PATH="$T/bin:$PATH" PY="$T/bin/databricks" GATE_LOG="$T/l1" bash "$G" --dry-run >"$T/o1" 2>&1 </dev/null; rc=$?
[[ $rc -eq 0 ]] && ok "dry-run, no stub: exit 0" || bad "dry-run exit $rc"
[[ ! -e "$T/calls" ]] && ok "dry-run performs no install, no submit, no databricks call" || bad "dry-run called: $(head -1 "$T/calls")"
n=0; for s in install seed walks find qb; do grep -q "^STEP $s: " "$T/o1" && n=$((n+1)); done
[[ $n -eq 5 ]] && ok "prints all 5 step commands" || bad "prints $n of 5 step commands"
awk '/^STEP /{print $2}' "$T/o1" | tr '\n' ' ' | grep -q '^install: seed: walks: find: qb: $' && ok "steps run in order install,seed,walks,find,qb" || bad "step order: $(awk '/^STEP /{print $2}' "$T/o1" | tr '\n' ' ')"
grep -q '^STEP install: .*install_sha.py 03ab448f3e94 --app inspire-rc2g-uae' "$T/o1" && ok "install step: SHA from GATE_SHA on inspire-rc2g-uae" || bad "install step wrong"
grep -q 'rc46_walks.sh' "$T/o1" && grep -q 'upg_seed\|gate47j_collect.py seed' "$T/o1" && ok "seed and rc46 walks steps present" || bad "seed/walks step missing"
for s in install seed walks find qb; do
  GATE_SHA=03ab448f3e94 GATE_STUB_FAIL=$s GATE_LOG="$T/l_$s" bash "$G" --dry-run >"$T/o_$s" 2>&1 </dev/null; rc=$?
  # abort on first failure: steps before $s are PASS, steps after $s are SKIP and never printed as STEP; install (first) has no earlier PASS
  [[ $rc -ne 0 ]] && grep -q "^FAIL $s" "$T/o_$s" && { [[ $s == install ]] || grep -q '^PASS' "$T/o_$s"; } && ok "stubbed $s fails: exit $rc, summary FAIL $s, earlier steps PASS" || bad "stubbed $s: exit $rc"
  after=0; seen=0; for x in install seed walks find qb; do [[ $seen -eq 1 ]] && { grep -q "^STEP $x: " "$T/o_$s" && after=1; grep -q "^SKIP $x" "$T/o_$s" || after=1; }; [[ $x == $s ]] && seen=1; done
  [[ $after -eq 0 ]] && ok "stubbed $s: every later step SKIPped, none run" || bad "stubbed $s: a later step ran or is not SKIP"
done
a=$(GATE_SHA=03ab448f3e94 GATE_LOG="$T/la" bash "$G" --dry-run 2>&1 </dev/null | grep -o 'logs /tmp/[^)]*'); b=$(GATE_SHA=03ab448f3e94 bash "$G" --dry-run 2>&1 </dev/null | grep -o 'logs /tmp/[^)]*')
[[ -n "$a$b" && "$a" != "$b" ]] && ok "default log dir is per run (mktemp)" || bad "log dir not per run ($a / $b)"
grep -nE '/tmp/[a-z0-9_]+\.(log|txt)' "$G" >/dev/null && bad "fixed /tmp path in gate47j.sh" || ok "no fixed /tmp path in gate47j.sh"
# SHA is a parameter: no default (error+usage), env and --sha both reach the install step, no hardcoded SHA in the gate files
env -u GATE_SHA bash "$G" --dry-run >"$T/n1" 2>&1 </dev/null; rc=$?
[[ $rc -ne 0 ]] && grep -q '^usage:' "$T/n1" && ! grep -q '^STEP ' "$T/n1" && ok "no SHA: usage error, exit $rc, no step run" || bad "no SHA did not error with usage (rc $rc)"
env -u GATE_SHA bash "$G" --dry-run --sha abc123def456 >"$T/n2" 2>&1 </dev/null
grep -q 'install_sha.py abc123def456 ' "$T/n2" && ok "--sha reaches the install step" || bad "--sha not used"
grep -nE '\b[0-9a-f]{12}\b' "$G" "$D/gate47j_collect.py" | grep -v 'install-tool@' >/dev/null && bad "hardcoded 12-hex SHA in gate files" || ok "no hardcoded SHA in gate47j.sh / gate47j_collect.py"
# C06_APP (v12 finding): the walks step exports the gate app URL unless the caller set it
grep '^STEP walks: ' "$T/o1" | grep -q 'export RC_SHA=[0-9a-f]* C06_APP=${C06_APP:-$GATE_APPURL};' && ok "walks step exports C06_APP = gate app URL" || bad "walks step does not export C06_APP=gate app"
GATE_SHA=03ab448f3e94 C06_APP=https://caller-set.example GATE_LOG="$T/lc" bash "$G" --dry-run 2>&1 </dev/null | grep '^STEP walks: ' | grep -q 'C06_APP=${C06_APP:-$GATE_APPURL}' && ok "caller-set C06_APP wins" || bad "caller-set C06_APP overridden"
# ---- X5 (b394 findings 1-5): fail-first fixtures ----
# fake databricks: apps get -> $FAKE_APP_JSON; jobs get-run -> SUCCESS; workspace export <p>/results.json -> $FAKE_ROWS
cat >"$T/bin/dbx" <<'EOF'
#!/bin/sh
echo "$@" >>"$FAKE_CALLS"
[ -n "$FAKE_TASKS" ] || FAKE_TASKS='[{"run_id":11,"attempt_number":0}]'
case "$1 $2" in
  "apps get") echo "${FAKE_APP_JSON:-{}}";;
  "jobs get-run") echo '{"state":{"life_cycle_state":"TERMINATED","result_state":"SUCCESS"},"tasks":'"$FAKE_TASKS"'}';;
  "workspace export") echo "$FAKE_ROWS";;
esac
EOF
chmod +x "$T/bin/dbx"; mkdir -p "$T/fb"; cp "$T/bin/dbx" "$T/fb/databricks"; export FAKE_CALLS="$T/fcalls"
# 3 empty URL must refuse, with no install
mkdir -p "$T/repo/.git"; : >"$FAKE_CALLS"
GATE_SHA=03ab448f3e94 INSPIRE_REPO="$T/repo" PATH="$T/fb:$PATH" PY=python3 GATE_LOG="$T/le" FAKE_APP_JSON='{}' bash "$G" >"$T/oe" 2>&1 </dev/null; rc=$?
[[ $rc -ne 0 ]] && grep -q '^REFUSE' "$T/oe" && ! grep -q '^STEP ' "$T/oe" && ok "empty app URL: gate refuses (exit $rc), no step run" || bad "empty app URL did not refuse (rc $rc)"
GATE_SHA=03ab448f3e94 INSPIRE_REPO="$T/repo" PATH="$T/fb:$PATH" PY=python3 GATE_LOG="$T/lu" FAKE_APP_JSON='{"url":"https://x.example"}' GATE_STUB_FAIL=install bash "$G" >"$T/ou" 2>&1 </dev/null
[[ $(grep -c '^apps get' "$FAKE_CALLS") -eq 2 ]] && ok "app URL derived by one databricks apps get per gate run" || bad "apps get count $(grep -c '^apps get' "$FAKE_CALLS") (want 1 per run, 2 runs)"
# 4 required installer args, INSPIRE_REPO, tag/warehouse/catalog passed
for v in GATE_WAREHOUSE GATE_CATALOG GATE_TAG; do env -u $v GATE_SHA=03ab448f3e94 bash "$G" --dry-run >"$T/m_$v" 2>&1 </dev/null; rc=$?; [[ $rc -eq 2 ]] && grep -q "$v is required" "$T/m_$v" && ! grep -q '^STEP ' "$T/m_$v" && ok "missing $v: usage error, no step" || bad "missing $v rc $rc"; done
grep '^STEP install: ' "$T/o1" | grep -q -- '--warehouse wh_x --catalog cat_x --tag v0.0.0-t' && ok "install step passes --warehouse --catalog --tag" || bad "install step lacks warehouse/catalog/tag"
GATE_SHA=03ab448f3e94 INSPIRE_REPO="$T/nonexistent" PATH="$T/fb:$PATH" bash "$G" >"$T/or" 2>&1 </dev/null; rc=$?
[[ $rc -ne 0 ]] && grep -q 'INSPIRE_REPO' "$T/or" && ok "bad INSPIRE_REPO refused" || bad "bad INSPIRE_REPO accepted"
for f in install_guard.py build_release.sh build_release.py install_sha.py; do [[ -f "$D/../../tools/install/$f" ]] || bad "tools/install/$f missing from the gate branch"; done; ok "tools/install files present"
# 5 RC_SHA exported to walks and one installs.jsonl, ONLY unset in the walks step
grep '^STEP walks: ' "$T/o1" | grep -q 'unset ONLY; export RC_SHA=03ab448f3e94 ' && ok "walks step: ONLY unset, RC_SHA=SHA exported" || bad "walks step lacks unset ONLY / RC_SHA"
grep -q 'INSTALLS_JSONL' "$G" && grep -q 'INSTALLS_JSONL' "$D/walk_suite.py" && grep -q 'INSTALLS_JSONL' "$D/../../tools/install/install_sha.py" && ok "installer, gate and walk_suite share one installs.jsonl path" || bad "installs.jsonl path not shared"
# 1 AMBER row must FAIL (control: all-PASS passes), 2 missing walk must FAIL
C="$D/gate47j_collect.py"; mkdir -p "$T/d"
GATE_APPURL=https://x.example PATH="$T/fb:$PATH" FAKE_ROWS='{"rows":[{"id":"a","rag":"PASS"},{"id":"b","rag":"AMBER"}]}' python3 -I "$C" collect w1 1 /o "$T/d" --profile p >/dev/null 2>&1; rc=$?
[[ $rc -ne 0 ]] && ok "AMBER row fails the gate collector (exit $rc)" || bad "AMBER row passed"
for r in NOT-RUN SKIP ERROR ""; do PATH="$T/fb:$PATH" FAKE_ROWS="{\"rows\":[{\"id\":\"a\",\"rag\":\"$r\"}]}" python3 -I "$C" collect w1 1 /o "$T/d" --profile p >/dev/null 2>&1 && bad "rag '$r' passed" || ok "rag '$r' fails"; done
PATH="$T/fb:$PATH" FAKE_ROWS='{"rows":[{"id":"a","rag":"PASS"}]}' python3 -I "$C" collect w1 1 /o "$T/d" --profile p >/dev/null 2>&1 && ok "control: all-PASS rows pass" || bad "control all-PASS failed"
# REQ-668 gateopus: a retried walk (2 attempts) fails and names both task runs; the all-PASS control above is 1 attempt
PATH="$T/fb:$PATH" FAKE_TASKS='[{"run_id":11,"attempt_number":0},{"run_id":12,"attempt_number":1}]' FAKE_ROWS='{"rows":[{"id":"a","rag":"PASS"}]}' python3 -I "$C" collect w1 1 /o "$T/d" --profile p >"$T/att" 2>&1 && bad "a retried walk passed the collector" || { grep -q "attempts 2 \['11', '12'\]" "$T/att" && ok "retried walk fails and names both attempts" || bad "retry not named: $(cat "$T/att")"; }
mk() { : >"$1"; for n in "$@"; do [[ $n == "$1" ]] && continue; echo "$n run 7 results /Workspace/x/$n" >>"$1"; done; }
mk "$T/r5" suite runs docs c06 match; mk "$T/r6" suite runs docs c06 match c12; mk "$T/r0"
PATH="$T/fb:$PATH" FAKE_ROWS='{"rows":[{"id":"a","rag":"PASS"}]}' python3 -I "$C" walks "$T/d" "$T/r5" --profile p >"$T/w5" 2>&1; rc=$?
[[ $rc -ne 0 ]] && grep -q 'walks mismatch' "$T/w5" && ok "5 of 6 walks (c12 missing) fails" || bad "missing walk passed (rc $rc)"
PATH="$T/fb:$PATH" python3 -I "$C" walks "$T/d" "$T/r0" --profile p >/dev/null 2>&1 && bad "empty runids passed" || ok "empty runids fails"
PATH="$T/fb:$PATH" FAKE_ROWS='{"rows":[{"id":"a","rag":"PASS"}]}' python3 -I "$C" walks "$T/d" "$T/r6" --profile p >/dev/null 2>&1 && ok "control: all 6 walks PASS" || bad "control 6 walks failed"
# ---- Y2 (b394 findings 6-11): fail-first fixtures ----
I="$D/../../tools/install"
# 6 install proof ties the backend to the install: source_code_path under the install folder, or agentVersion = build version
r=$(cd "$I" && python3 -I -c '
import sys; sys.path.insert(0, ".")
import install_sha as m
f="/Workspace/Users/u/inspire_install/abc_1"; b={"version":"1.2.3"}
print(m.backend_tied({"source_code_path":"/Workspace/Users/u/other/x"},{"agentVersion":"9"},b,f),
      m.backend_tied({"source_code_path":f+"/app"},{"agentVersion":"9"},b,f),
      m.backend_tied({"source_code_path":"/x"},{"agentVersion":"1.2.3"},b,f),
      m.backend_tied({},{},b,f))' 2>&1 | tail -1)
[[ "$r" == "False True True False" ]] && ok "install proof: backend tied to the install folder or agentVersion" || bad "install proof does not tie the backend ($r)"
# 9(ii) a failed git fetch refuses before any workspace call; 11 INSPIRE_REPO has no default
mkdir -p "$T/gb" "$T/gr/.git"
printf '#!/bin/sh\ncase "$3" in fetch) exit 1;; esac\ncase "$*" in *rev-parse*) echo 0123456789abcdef0123456789abcdef01234567;; esac\n' >"$T/gb/git"
printf '#!/bin/sh\necho "$@" >>%s/dcalls\n' "$T" >"$T/gb/databricks"; chmod +x "$T/gb/git" "$T/gb/databricks"; : >"$T/dcalls"
INSPIRE_REPO="$T/gr" PATH="$T/gb:$PATH" python3 -I "$I/install_sha.py" origin/x --app a --assets-tar build >"$T/if" 2>&1; rc=$?
[[ $rc -ne 0 && ! -s "$T/dcalls" ]] && grep -q 'git fetch failed' "$T/if" && ok "failed git fetch refuses before any install step" || bad "failed fetch not refused (rc $rc)"
env -u INSPIRE_REPO PATH="$T/gb:$PATH" python3 -I "$I/install_sha.py" 0123456789abcdef0123456789abcdef01234567 --app a --assets-tar build >"$T/ir" 2>&1; rc=$?
[[ $rc -ne 0 && ! -s "$T/dcalls" ]] && grep -q 'INSPIRE_REPO' "$T/ir" && ok "install_sha.py: no INSPIRE_REPO default, refuses" || bad "install_sha.py accepted a missing INSPIRE_REPO (rc $rc)"
# 9(i) a subfolder without a readable results.json is red
cat >"$T/fb/databricks" <<'EOF'
#!/bin/sh
[ -n "$FAKE_TASKS" ] || FAKE_TASKS='[{"run_id":11,"attempt_number":0}]'
case "$1 $2" in
  "jobs get-run") echo '{"state":{"life_cycle_state":"TERMINATED","result_state":"SUCCESS"},"tasks":'"$FAKE_TASKS"'}';;
  "workspace list") echo '[{"object_type":"DIRECTORY","path":"/o/a"},{"object_type":"DIRECTORY","path":"/o/b"}]';;
  "workspace export") case "$3" in /o/a/results.json) echo '{"rows":[{"id":"x","rag":"PASS"}]}';; *) exit 1;; esac;;
esac
EOF
PATH="$T/fb:$PATH" python3 -I "$C" collect w9 1 /o "$T/d" --profile p >/dev/null 2>&1 && bad "unreadable results.json subfolder passed" || ok "unreadable results.json subfolder is red"
# y29: the walk's own _scripts folder (per-run script copy, never has results.json) is not a result folder; a real unreadable sibling stays red
cat >"$T/fb/databricks" <<'EOF'
#!/bin/sh
[ -n "$FAKE_TASKS" ] || FAKE_TASKS='[{"run_id":11,"attempt_number":0}]'
case "$1 $2" in
  "jobs get-run") echo '{"state":{"life_cycle_state":"TERMINATED","result_state":"SUCCESS"},"tasks":'"$FAKE_TASKS"'}';;
  "workspace list") echo '[{"object_type":"DIRECTORY","path":"/o/_scripts"},{"object_type":"DIRECTORY","path":"/o/a"}]';;
  "workspace export") case "$3" in /o/a/results.json) echo '{"rows":[{"id":"x","rag":"PASS"}]}';; *) exit 1;; esac;;
esac
EOF
PATH="$T/fb:$PATH" python3 -I "$C" collect w9s 1 /o "$T/d" --profile p >/dev/null 2>&1 && ok "_scripts subfolder without results.json is not red" || bad "_scripts subfolder reported UNREADABLE (y29)"
# 9(iii) seed reads run_id from body, only on status 200; 9(iv) a run that never terminates times out
cp "$T/bin/dbx" "$T/fb/databricks"; printf '#!/bin/sh\necho "SUBMITTED {\\"run_id\\": 1, \\"out\\": \\"/o\\"}"\n' >"$T/bin/submitpy"; chmod +x "$T/bin/submitpy"
mkdir -p "$T/ds"
GATE_APPURL=https://x.example PY="$T/bin/submitpy" PATH="$T/fb:$PATH" FAKE_ROWS='{"session":"S1","status":200,"other":{"run_id":9},"body":{"run_id":5}}' python3 -I "$C" seed "$T/ds" --profile p >/dev/null 2>&1
grep -q 'RUNS_RUN=5$' "$T/ds/seed.env" 2>/dev/null && bad "seed RUNS_RUN is a job run id, not an own plan id" || ok "seed RUNS_RUN is not the Discover job run id"
rm -f "$T/ds/seed.env"
GATE_APPURL=https://x.example PY="$T/bin/submitpy" PATH="$T/fb:$PATH" FAKE_ROWS='{"session":"S1","status":500,"body":{"run_id":5}}' python3 -I "$C" seed "$T/ds" --profile p >/dev/null 2>&1
[[ ! -e "$T/ds/seed.env" ]] && ok "seed with a non-200 answer fails" || bad "seed non-200 wrote seed.env"
# gaterc (REQ-668): the seed launches two run plans as the walk SP: a finished one (RUNS_RUN) and one held running through the runs walk (RUNS_OWN); `walks` cancels the held one after
cat >"$T/bin/submitpy" <<'EOF2'
#!/bin/sh
a="$*"; l=; while [ $# -gt 0 ]; do [ "$1" = --label ] && l=$2; shift; done; echo "$l ${a#* -- }" >>"$SUBS"; echo "SUBMITTED {\"run_id\": 1, \"out\": \"/o/$l\"}"
EOF2
cat >"$T/fb/databricks" <<'EOF2'
#!/bin/sh
case "$1 $2" in
  "jobs get-run") echo "$3" >>"$GETS"; echo '{"state":{"life_cycle_state":"TERMINATED","result_state":"SUCCESS"},"tasks":[{"run_id":11}]}';;
  "apps get") echo '{"url":"https://built.example"}';;
  "workspace export") case "$3" in /o/gate_inv/seed_inventory.json) echo '{"usecases":{"usecases":[{"Name":"Plan Bakes"}]}}';; /o/gate_build/results.json) d='{"rows":[{"id":"L02_card","rag":"PASS","detail":"status=done v1 job=7 app=c47c-plan RUNNING/SUCCEEDED assets="}]}'; echo "${BUILT:-$d}";; /o/gate_seed/seed_discover.json) echo '{"session":"S1","status":200,"body":{"run_id":5}}';; /o/gate_seed_done/seed_plan.json) echo '{"id":"S2-done","session":"S2","job":"77"}';;
    /o/gate_seed_held/seed_plan.json) echo "${HELD:-{\"id\":\"S3-held\",\"session\":\"S3\",\"job\":\"88\"}}";; /o/*/results.json) echo '{"rows":[{"id":"x","rag":"PASS"}]}';; *) exit 1;; esac;;
esac
EOF2
chmod +x "$T/bin/submitpy" "$T/fb/databricks"; : >"$T/subs"; : >"$T/gets"
SUBS="$T/subs" GETS="$T/gets" GATE_APPURL=https://x.example PY="$T/bin/submitpy" PATH="$T/fb:$PATH" python3 -I "$C" seed "$T/ds" --profile p >/dev/null 2>&1
grep -q 'RUNS_RUN=S2-done$' "$T/ds/seed.env" 2>/dev/null && grep -q 'RUNS_OWN=S3-held$' "$T/ds/seed.env" && ok "gaterc seed: RUNS_RUN is a finished own plan, RUNS_OWN a launched held plan" || bad "gaterc seed plans missing: $(cat "$T/ds/seed.env" 2>/dev/null | tr '\n' ' ')"
grep -qx 5 "$T/gets" && grep -qx 77 "$T/gets" && ! grep -qx 88 "$T/gets" && grep -q '^gate_seed_held --phase plan --name held' "$T/subs" && ok "gaterc seed: Discover and done-plan jobs waited, held plan not waited" || bad "gaterc seed waits: $(tr '\n' ' ' <"$T/gets")"
grep -q "^export C06_APP=https://built.example$" "$T/ds/seed.env" 2>/dev/null && grep -q "^export C12_USECASE='Plan Bakes'$" "$T/ds/seed.env" && grep -q '^gate_build --phase install --session S1 --mvp Plan Bakes' "$T/subs" && ok "D-C63-9 seed: builds an App on the fresh session and points c06/c12 at it" || bad "D-C63-9 seed did not build an App: $(tr '\n' ' ' <"$T/ds/seed.env" 2>/dev/null)"
rm -f "$T/ds/seed.env"; BUILT='{"rows":[{"id":"L02_card","rag":"FAIL","detail":"app=NOT OK"}]}' SUBS="$T/subs" GETS="$T/gets" GATE_APPURL=https://x.example PY="$T/bin/submitpy" PATH="$T/fb:$PATH" python3 -I "$C" seed "$T/ds" --profile p >/dev/null 2>&1
[[ ! -e "$T/ds/seed.env" ]] && ok "D-C63-9 seed: a build with no App fails the seed" || bad "D-C63-9 seed wrote seed.env without a built App"
rm -f "$T/ds/seed.env"; HELD='{"id":null,"note":"launch 200 queued"}' SUBS="$T/subs" GETS="$T/gets" GATE_APPURL=https://x.example PY="$T/bin/submitpy" PATH="$T/fb:$PATH" python3 -I "$C" seed "$T/ds" --profile p >/dev/null 2>&1
[[ ! -e "$T/ds/seed.env" ]] && ok "gaterc seed: a held plan with no submitted job fails the seed" || bad "gaterc seed accepted an unlaunched held plan"
mkdir -p "$T/rq"; printf '[{"id":"N02_openrun","rag":"PASS","detail":"deep-link #/build/1 (session not among 5 listed runs)"}]' >"$T/rq/c12.rows.json"
python3 -I "$C" require "$T/rq" c12:N02_openrun >/dev/null 2>&1 && bad "D-C63-9 qb passed N02 through the deep link the walks collector counts red" || ok "D-C63-9 qb judges rows like the walks collector (N02 deep-link is red)"
printf 'export RUNS_OWN=S3-held\n' >"$T/ds/seed.env"; : >"$T/subs"; printf 'runs SUBMITTED {"run_id": 3, "out": "/o/r"}\n' >"$T/ri"
SUBS="$T/subs" GETS="$T/gets" GATE_APPURL=https://x.example PY="$T/bin/submitpy" PATH="$T/fb:$PATH" python3 -I "$C" walks "$T/ds" "$T/ri" --profile p >/dev/null 2>&1
grep -q '^gate_release --phase cancel --plan S3-held' "$T/subs" && ok "gaterc walks: the held plan is cancelled after the walks end" || bad "gaterc walks did not release the held plan"
rm -f "$T/ds/seed.env"
printf '#!/bin/sh\ncase "$1 $2" in "jobs get-run") echo "{\\"state\\":{\\"life_cycle_state\\":\\"RUNNING\\"}}";; esac\n' >"$T/fb/databricks"
GATE_POLL=1 GATE_WAIT_TIMEOUT=2 PATH="$T/fb:$PATH" timeout 20 python3 -I "$C" collect w9 1 /o "$T/d" --profile p >"$T/wt" 2>&1; rc=$?
[[ $rc -ne 0 && $rc -ne 124 ]] && grep -q TIMEOUT "$T/wt" && ok "wait has a deadline (TIMEOUT)" || bad "wait has no deadline (rc $rc)"
# 7 an N02_openrun that passed by deep link is not green
cp "$T/bin/dbx" "$T/fb/databricks"
PATH="$T/fb:$PATH" FAKE_ROWS='{"rows":[{"id":"N02_openrun","rag":"PASS","detail":"deep-link #/build/1 (session not among 5 listed runs)"}]}' python3 -I "$C" collect w7 1 /o "$T/d" --profile p >/dev/null 2>&1 && bad "N02 deep-link PASS counted green" || ok "N02 deep-link PASS is not green"
PATH="$T/fb:$PATH" FAKE_ROWS='{"rows":[{"id":"N02_openrun","rag":"PASS","detail":"opened #0 of 5"}]}' python3 -I "$C" collect w7 1 /o "$T/d" --profile p >/dev/null 2>&1 && ok "control: N02 via the Open run button is green" || bad "control N02 failed"
# 10 hygiene: no tracked pyc or installs.jsonl, no user address in rc46_walks.sh
[[ -z "$(git -C "$D" ls-files | grep -E '\.pyc$|(^|/)installs\.jsonl$')" ]] && ok "no tracked pyc or installs.jsonl" || bad "pyc or installs.jsonl tracked"
grep -q '@databricks.com' "$D/../scripts/rc46_walks.sh" && bad "user address in rc46_walks.sh" || ok "no user address in rc46_walks.sh"
# 11 unknown arg and malformed SHA are refused
GATE_SHA=03ab448f3e94 bash "$G" --dry-run --bogus >"$T/ua" 2>&1 </dev/null; rc=$?
[[ $rc -eq 2 ]] && ! grep -q '^STEP ' "$T/ua" && ok "unknown arg refused (exit 2)" || bad "unknown arg not refused (rc $rc)"
GATE_SHA='origin/main;x' bash "$G" --dry-run >"$T/bs" 2>&1 </dev/null; rc=$?
[[ $rc -eq 2 ]] && ! grep -q '^STEP ' "$T/bs" && ok "malformed SHA refused (exit 2)" || bad "malformed SHA not refused (rc $rc)"
# 3 no committed URL or workspace id
grep -nE 'databricksapps\.com|\b[0-9]{16}\b' "$G" "$C" "$D/../scripts/rc46_walks.sh" | grep -vE 'SESSION=|FX_|fixture' >/dev/null && bad "hard-coded app URL or workspace id" || ok "no hard-coded app URL or workspace id in gate47j.sh, gate47j_collect.py, rc46_walks.sh"
# y2c finding 10: one installer (tools/install), no committed e-mail address in the files the gate runs
[[ ! -e "$D/install_sha.py" ]] && ok "no duplicate coord47/walk/install_sha.py" || bad "duplicate coord47/walk/install_sha.py still tracked"
grep -q 'sys.path.insert.*tools.*install' "$D/walk_suite.py" && ok "walk_suite.py imports the installer from tools/install" || bad "walk_suite.py does not point at tools/install"
GF="$G $C $D/../scripts/rc46_walks.sh $D/walk_suite.py $D/submit_walk.py $D/cuj_a/submit_walk.py $D/cuj_c/submit_walk.py $D/cov_docs/submit_walk.py $D/../../tools/install/*.py $D/../../tools/install/*.sh"
grep -nE '[A-Za-z0-9._-]+@[A-Za-z0-9-]+\.(com|net|org|io)' $GF >"$T/em" && bad "hard-coded e-mail in gate files: $(head -1 "$T/em")" || ok "no hard-coded e-mail address in the gate files"
# gateopus (REQ-668): a serverless one-time run with no max_retries is retried by Jobs (runs walk 577540716683833 had task attempts 0 and 1 into one out dir: the retry re-archived the throwaway attempt 0 deleted and hid attempt 0's rows). Serverless retries unless the task sets max_retries 0 AND disable_auto_optimization (app/agent/tests/unit/v130_run_once_jobs_test.py); every walk submit sends both and the preflight demands both.
mkdir -p "$T/rb"; printf '#!/bin/sh\ncase "$1 $2" in "current-user me") echo "{\\"userName\\":\\"u\\"}";; "jobs submit") shift 4; echo "$1" >>%s/sub.json; echo "{\\"run_id\\":1}";; esac\n' "$T" >"$T/rb/databricks"; chmod +x "$T/rb/databricks"
for f in "$D/submit_walk.py" "$D/cuj_a/submit_walk.py" "$D/cuj_c/submit_walk.py" "$D/cov_docs/submit_walk.py"; do
  rm -f "$T/sub.json"; mkdir -p "$T/sw"; cp "$f" "$T/sw/submit_walk.py"; : >"$T/sw/x.mjs"
  PATH="$T/rb:$PATH" python3 -I "$T/sw/submit_walk.py" x.mjs --no-wait >/dev/null 2>&1 </dev/null
  python3 -c 'import json,sys; b=json.loads(open(sys.argv[1]).read()); sys.exit(0 if b["tasks"] and all(t.get("max_retries")==0 and t.get("disable_auto_optimization") is True for t in b["tasks"]) else 1)' "$T/sub.json" 2>/dev/null && ok "${f#$D/} submits max_retries 0 and disable_auto_optimization on every task" || bad "${f#$D/} submit has no max_retries 0 (Jobs retries the walk)"
done
grep -q '"max_retries": 0, "disable_auto_optimization": True' "$D/walk_suite.py" && ok "walk_suite.py tasks set max_retries 0 and disable_auto_optimization" || bad "walk_suite.py tasks lack max_retries 0"
grep -q "grep -q '\"max_retries\": 0, \"disable_auto_optimization\": True'" "$D/../scripts/rc46_walks.sh" && ok "rc46 preflight demands max_retries 0" || bad "rc46 preflight does not demand max_retries 0"
exit $fail
