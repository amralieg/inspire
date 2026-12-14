#!/bin/bash
# usage: wait.sh PROFILE RUN_ID OUTFILE   (run in the background; writes the final state to OUTFILE)
until s=$(databricks jobs get-run "$2" --profile "$1" -o json | python3 -c "import sys,json;d=json.load(sys.stdin)['state'];print(d['life_cycle_state'],d.get('result_state',''))"); [[ "$s" =~ ^(TERMINATED|INTERNAL_ERROR|SKIPPED) ]]; do sleep 30; done
echo "$s" > "$3"
