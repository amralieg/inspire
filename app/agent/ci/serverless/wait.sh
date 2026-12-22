#!/bin/bash
r=$1; p=$2
while true; do s=$(databricks jobs get-run $r --profile $p -o json | python3 -c "import json,sys;d=json.load(sys.stdin);print(d['state']['life_cycle_state'], d['tasks'][0]['run_id'])"); case "$s" in TERMINATED*|INTERNAL_ERROR*|SKIPPED*) break;; esac; sleep 20; done
echo $s
