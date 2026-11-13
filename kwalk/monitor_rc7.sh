#!/bin/bash
# rc.7 run monitor (lane K). Usage: monitor_rc7.sh <run_id> <session_id>. Reads the App's own routes (the step table is App-SP only).
RUN=$1; SID=$2
U=https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com
DB=inspire_kinds_rc7._inspire; WH=0ece1cdc84e98661
while true; do
  TOK=$(databricks auth token --profile my-uae 2>/dev/null | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])' 2>/dev/null)
  ST=$(curl -s -H "Authorization: Bearer $TOK" "$U/api/run/$RUN" | python3 -c 'import sys,json
try:
  d=json.load(sys.stdin); print(d.get("life_cycle_state"), d.get("result_state") or "-", (d.get("state_message") or "")[:160])
except Exception as e: print("RUN-READ-ERR", e)' 2>/dev/null)
  SESS=$(curl -s -H "Authorization: Bearer $TOK" "$U/api/inspire/session?inspire_database=$DB&warehouse_id=$WH&session_id=$SID" | python3 -c 'import sys,json
try:
  d=json.load(sys.stdin); s=d.get("session",d); print("pct=%s status=%s"%(s.get("completed_percent"),str(s.get("current_status"))[:80]))
except Exception as e: print("SESS-ERR")' 2>/dev/null)
  ERRS=$(curl -s -H "Authorization: Bearer $TOK" "$U/api/inspire/steps?inspire_database=$DB&warehouse_id=$WH&session_id=$SID" | python3 -c 'import sys,json
try:
  d=json.load(sys.stdin); rows=d.get("steps",d) if isinstance(d,dict) else d
  rows=rows if isinstance(rows,list) else []
  bad=[r for r in rows if str(r.get("status","")).lower() in ("ended_error","error","failed")]
  print("steps=%d errors=%d last=%s"%(len(rows),len(bad),(str(bad[-1].get("message",""))[:200] if bad else "none")))
except Exception as e: print("STEPS-ERR")' 2>/dev/null)
  echo "$(date -u +%H:%M:%S) run=$ST | $SESS | $ERRS"
  case "$ST" in TERMINATED*|INTERNAL_ERROR*|SKIPPED*) echo "TERMINAL $ST"; exit 0;; esac
  sleep 60
done
