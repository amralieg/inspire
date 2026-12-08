#!/usr/bin/env bash
# fails.sh <run_id> <out_prefix>: per-suite distinct failing lines of one CI run (timings stripped)
cd ~/workspace/inspire-ops/coord47
R=$(python3 -c "import json;print([json.loads(l) for l in open('ci/runs.jsonl') if json.loads(l)['run_id']==$1][0]['results'])")
databricks workspace list $R -p my-uae -o json | python3 -c 'import json,sys;[print(o["path"]) for o in json.load(sys.stdin) if o["path"].endswith(".json")]' > /tmp/fl_$1.txt
for s in python backend frontend funit shell checks installer; do : > $2_${s}_fails.txt; done
while read f; do k=$(basename $f .json); s=${k%%_*}; databricks workspace export $f --format AUTO -p my-uae 2>/dev/null | python3 -c "import json,sys,re
d=json.load(sys.stdin)
for l in d.get('fails',[]):
    if 'failing tests:' in l: continue
    print('$k\t'+re.sub(r' \([0-9.]+m?s\)\s*$','',l.strip())[:300])" >> $2_${s}_fails.txt; done < /tmp/fl_$1.txt
