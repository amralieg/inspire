#!/bin/bash
# rc10a: poll both MVP builds every 120 s. Exits when either job run reaches a terminal state.
APP=https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com
OUT=<MAC_HOME>/claude/inspire/kwalk/runs/rc10a_mvp/follow.log
for i in $(seq 1 60); do
  TOK=$(databricks auth token --profile my-uae | python3 -c "import sys,json;print(json.load(sys.stdin)['access_token'])")
  for uc in N06-U06 N01-U01; do
    curl -s -m 60 -H "Authorization: Bearer $TOK" "$APP/api/inspire/implement/status?inspire_database=inspire_kinds_rc7._inspire&warehouse_id=0ece1cdc84e98661&session_id=5199055717730997259&use_case_id=$uc" | python3 -c "import sys,json,datetime;d=json.load(sys.stdin);l=d.get('latest') or {};print(datetime.datetime.utcnow().strftime('%H:%M:%S'),'$uc',l.get('spec_version'),l.get('status'),'|',str(l.get('status_message'))[:140],'| run',l.get('implement_run_id'),'| app',l.get('app_url'))" >> $OUT
  done
  for rid in 733248189057659 343136633321270; do
    databricks jobs get-run $rid --profile my-uae -o json 2>/dev/null | python3 -c "import sys,json;d=json.load(sys.stdin);s=d['state'];print('   run $rid',s.get('life_cycle_state'),s.get('result_state',''),s.get('state_message','')[:160])" >> $OUT 2>/dev/null
  done
  if grep -q "" /dev/null; then :; fi
  tail -4 $OUT | grep -q "TERMINATED\|INTERNAL_ERROR\|SKIPPED" && { echo DONE >> $OUT; break; }
  sleep 120
done
echo EXIT >> $OUT
