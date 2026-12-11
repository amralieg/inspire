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
case "$1 $2" in
  "apps get") echo "${FAKE_APP_JSON:-{}}";;
  "jobs get-run") echo '{"state":{"life_cycle_state":"TERMINATED","result_state":"SUCCESS"}}';;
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
mk() { : >"$1"; for n in "$@"; do [[ $n == "$1" ]] && continue; echo "$n run 7 results /Workspace/x/$n" >>"$1"; done; }
mk "$T/r5" suite runs docs c06 match; mk "$T/r6" suite runs docs c06 match c12; mk "$T/r0"
PATH="$T/fb:$PATH" FAKE_ROWS='{"rows":[{"id":"a","rag":"PASS"}]}' python3 -I "$C" walks "$T/d" "$T/r5" --profile p >"$T/w5" 2>&1; rc=$?
[[ $rc -ne 0 ]] && grep -q 'walks mismatch' "$T/w5" && ok "5 of 6 walks (c12 missing) fails" || bad "missing walk passed (rc $rc)"
PATH="$T/fb:$PATH" python3 -I "$C" walks "$T/d" "$T/r0" --profile p >/dev/null 2>&1 && bad "empty runids passed" || ok "empty runids fails"
PATH="$T/fb:$PATH" FAKE_ROWS='{"rows":[{"id":"a","rag":"PASS"}]}' python3 -I "$C" walks "$T/d" "$T/r6" --profile p >/dev/null 2>&1 && ok "control: all 6 walks PASS" || bad "control 6 walks failed"
# 3 no committed URL or workspace id
grep -nE 'databricksapps\.com|\b[0-9]{16}\b' "$G" "$C" "$D/../scripts/rc46_walks.sh" | grep -vE 'SESSION=|FX_|fixture' >/dev/null && bad "hard-coded app URL or workspace id" || ok "no hard-coded app URL or workspace id in gate47j.sh, gate47j_collect.py, rc46_walks.sh"
exit $fail
