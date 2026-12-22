#!/bin/bash
r=$1; p=$2
while true; do
  j=$(databricks jobs get-run $r --profile $p -o json)
  s=$(echo "$j" | python3 -c "import json,sys;d=json.load(sys.stdin);print(all(t['state']['life_cycle_state'] in ('TERMINATED','INTERNAL_ERROR','SKIPPED') for t in d['tasks']))")
  [ "$s" = True ] && break
  sleep 20
done
echo "$j" | python3 -c "import json,sys;d=json.load(sys.stdin);[print(t['task_key'], t['run_id'], t['state'].get('result_state', t['state']['life_cycle_state'])) for t in d['tasks']]"
