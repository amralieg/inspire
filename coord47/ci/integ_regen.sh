#!/usr/bin/env bash
# integ_regen.sh <worktree> <branch> <label>: serverless regen of the pushed branch head, commit the patch as "full regen", push, then full CI.
set -euo pipefail
WT=$1; BR=$2; LABEL=$3; CI=$(dirname "$(readlink -f "$0")"); P=my-uae
cd "$WT"; until out=$(git fetch -q origin 2>&1) && ! echo "$out" | grep -q dbgit; do s=$(echo "$out" | grep -oE 'retry in [0-9]+' | grep -oE '[0-9]+' || true); sleep $(( ${s:-30} + 2 )); done; head=$(git rev-parse origin/$BR)
rec=$(/usr/bin/python3.12 $CI/submit_ci.py origin/$BR --regen --label regen-$LABEL | tail -1); echo "$rec"
rid=$(echo "$rec" | python3 -c 'import json,sys; print(json.load(sys.stdin)["run_id"])'); out=$(echo "$rec" | python3 -c 'import json,sys; print(json.load(sys.stdin)["results"])')
until databricks jobs get-run $rid -p $P -o json | python3 -c 'import json,sys; s=json.load(sys.stdin)["state"]; sys.exit(0 if s["life_cycle_state"] in ("TERMINATED","INTERNAL_ERROR","SKIPPED") else 1)'; do sleep 20; done
st=$(databricks jobs get-run $rid -p $P -o json | python3 -c 'import json,sys; print(json.load(sys.stdin)["state"].get("result_state"))'); echo "regen $rid $st"; [ "$st" = SUCCESS ] || exit 1
tmp=$(mktemp -d); databricks workspace export $out/regen.patch.gz --format AUTO -p $P --file $tmp/r.patch.gz >/dev/null; gunzip $tmp/r.patch.gz
git checkout -q -B $BR $head
if [ -s $tmp/r.patch ]; then git apply --index $tmp/r.patch; git -c user.name="inspire coordinator 50" -c user.email=16246309+amralieg@users.noreply.github.com commit -qm "agent: full regen for c50 $LABEL (dist, app_shell web, embed, notebooks, bundle)

Built on Databricks serverless (coordinator 49 runner, regen run $rid) from ${head:0:9}.

Co-authored-by: Isaac <no-reply@databricks.com>"; git push -q origin $BR; fi
new=$(git rev-parse HEAD); git ls-remote origin $BR
/usr/bin/python3.12 $CI/submit_ci.py $new --label $LABEL-full | tail -1
