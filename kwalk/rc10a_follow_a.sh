#!/bin/bash
# rc10a: follow MVP-A (run 733248189057659) every 120 s until it terminates or 90 min pass.
APP=https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com
OUT=<MAC_HOME>/claude/inspire/kwalk/runs/rc10a_mvp/follow_a.log
for i in $(seq 1 45); do
  TOK=$(databricks auth token --profile my-uae | python3 -c "import sys,json;print(json.load(sys.stdin)['access_token'])")
  curl -s -m 60 -H "Authorization: Bearer $TOK" "$APP/api/inspire/implement/status?inspire_database=inspire_kinds_rc7._inspire&warehouse_id=0ece1cdc84e98661&session_id=5199055717730997259&use_case_id=N06-U06" | python3 -c "import sys,json,datetime;d=json.load(sys.stdin);l=d.get('latest') or {};print(datetime.datetime.utcnow().strftime('%H:%M:%S'),'N06-U06',l.get('spec_version'),l.get('status'),'|',str(l.get('status_message'))[:140],'| app',l.get('app_url'))" >> $OUT
  databricks jobs get-run 733248189057659 --profile my-uae -o json 2>/dev/null | python3 -c "import sys,json;d=json.load(sys.stdin);s=d['state'];print('   run 733248189057659',s.get('life_cycle_state'),s.get('result_state',''),s.get('state_message','')[:160])" >> $OUT 2>/dev/null
  if tail -1 $OUT | grep -q "TERMINATED\|INTERNAL_ERROR\|SKIPPED"; then echo DONE >> $OUT; break; fi
  sleep 120
done
echo EXIT >> $OUT
