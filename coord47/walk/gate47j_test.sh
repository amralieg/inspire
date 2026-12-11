#!/usr/bin/env bash
# gate47j.sh --dry-run tests (INS-AMR-34, w3_v7): no Databricks needed. A dry run performs no install and no submit, prints each step command, and exits non-zero when a step is stubbed to fail.
set -u
D=$(cd "$(dirname "$0")" && pwd); G="$D/../scripts/gate47j.sh"; T=$(mktemp -d /tmp/gate47j_t.XXXXXX); fail=0
ok() { echo "PASS $1"; }; bad() { echo "FAIL $1"; fail=1; }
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
grep '^STEP walks: ' "$T/o1" | grep -q 'export C06_APP=https://inspire-rc2g-uae-[0-9]*\.[0-9]*\.azure\.databricksapps\.com;' && ok "walks step exports C06_APP = gate app URL" || bad "walks step does not export C06_APP=gate app"
GATE_SHA=03ab448f3e94 C06_APP=https://caller-set.example GATE_LOG="$T/lc" bash "$G" --dry-run 2>&1 </dev/null | grep '^STEP walks: ' | grep -q 'export C06_APP=https://caller-set.example;' && ok "caller-set C06_APP wins" || bad "caller-set C06_APP overridden"
exit $fail
