#!/bin/bash
# v317: my-gcp and my-aws are at the 100-App limit. Lists STOPPED Apps (read-only); deleting is Amr's call.
for p in my-gcp my-aws; do echo "== $p STOPPED Apps"; databricks apps list --profile $p -o json | python3 -c "
import sys,json
for a in json.load(sys.stdin):
    if a.get('compute_status',{}).get('state')=='STOPPED': print(a['name'], a.get('creator',''))"; done
echo "To free a slot: databricks apps delete <name> --profile <p>"
