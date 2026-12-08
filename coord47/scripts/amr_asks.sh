#!/usr/bin/env bash
# Every open ask for Amr from inspire coordinator 49, in one run. Each step prints what it changes and reads it back.
# Steps that are already done are skipped, so running it twice is safe. Questions that need words, not a grant, are printed at the end.
# Run:  bash ~/workspace/inspire-ops/coord47/scripts/amr_asks.sh
set -uo pipefail
P=my-uae
D=$(cd "$(dirname "$0")" && pwd)
echo "Signed in as $(databricks current-user me -p $P -o json | python3 -c 'import json,sys; print(json.load(sys.stdin)["userName"])') on $P"; echo

echo "== 1/4 C47-CUJ-C-F02: READ METADATA on schema inspire_kinds_rc7.c47_walk for App inspire-rc2g-uae's SP (unblocks Build MVP, T-E2E-04..06)"
if databricks grants get schema inspire_kinds_rc7.c47_walk --principal 2b2934d4-dc9f-4b87-9444-27cc4b82cc01 -p $P -o json | grep -q READ_METADATA; then
  echo "already granted, skipped"
else
  bash "$D/grant_app_read_metadata.sh" --yes
fi; echo

echo "== 2/4 C47-UPG-01: CAN_RUN on folder 3043451910924308 for walk SP inspire_test_nonadmin (unblocks the upgrade test seed)"
if databricks permissions get directories 3043451910924308 -p $P -o json | python3 -c '
import json,sys; d=json.load(sys.stdin)
sys.exit(0 if any(a.get("service_principal_name")=="7332c15d-aa7c-4a22-b18f-86b3d7e1f16f" for a in d.get("access_control_list",[])) else 1)'; then
  echo "already granted, skipped"
else
  bash "$D/grant_upg_seed.sh" b --yes
fi; echo

echo "== 3/4 C47-WALK-B4 / L-504: let warehouse 'Amr Warehouse' (0ece1cdc84e98661, X-Small serverless, used by App inspire-rc2g-uae) scale out to 3 clusters under load (today max 1; walkers hit the App's 50 s deadline when it queues). Costs only while busy; auto-stop unchanged"
cur=$(databricks warehouses get 0ece1cdc84e98661 -p $P -o json | python3 -c 'import json,sys; print(json.load(sys.stdin).get("max_num_clusters"))')
if [ "${cur:-1}" -ge 3 ]; then echo "already max_num_clusters=$cur, skipped"; else
  databricks warehouses get 0ece1cdc84e98661 -p $P -o json | python3 -c '
import json,sys; d=json.load(sys.stdin)
keep=["name","cluster_size","min_num_clusters","auto_stop_mins","enable_serverless_compute","warehouse_type","spot_instance_policy","enable_photon","channel","tags"]
e={k:d[k] for k in keep if k in d}; e["max_num_clusters"]=3; print(json.dumps(e))' > /tmp/amr_wh_edit.json
  databricks warehouses edit 0ece1cdc84e98661 -p $P --no-wait --json @/tmp/amr_wh_edit.json && sleep 3
  databricks warehouses get 0ece1cdc84e98661 -p $P -o json | python3 -c 'import json,sys; d=json.load(sys.stdin); print("now:", d["name"], d["cluster_size"], "clusters", d["min_num_clusters"], "-", d["max_num_clusters"])'
fi; echo

echo "== 4/4 C47-CUJ-A14: granted leg of the access-request journey. Creates temp schema inspire_kinds_rc7.c47a_a14 (3 rows, yours), the walk SP sends you ONE access request (one email), the script grants it, the walk sees the grant, then revoke + drop. Takes up to ~35 min"
if [ -f ~/.c49/a14_done ]; then echo "already ran $(cat ~/.c49/a14_done), skipped"; else
  git -C ~/workspace/inspire-ops fetch -q origin state/c47-cuj-a
  W=$(mktemp -d /tmp/amr_a14.XXXX); git -C ~/workspace/inspire-ops worktree add -q --detach "$W" origin/state/c47-cuj-a
  if bash "$W/coord47/scripts/cuj_a14_granted.sh"; then mkdir -p ~/.c49; date -u +%FT%TZ > ~/.c49/a14_done; fi
  git -C ~/workspace/inspire-ops worktree remove --force "$W"
fi; echo

mkdir -p ~/.c49 && date -u +%FT%TZ > ~/.c49/amr_asks_ran
cat <<'EOF'
== Done. Questions that need an answer in chat (no grant):
  Q1 REQ-608/640: where is ui-flow-review's probe.js (it was ~/.claude/skills/ui-flow-review/probe.js on your old Mac)? Paste it or name the path.
  Q2 REQ-125: anything wanted beyond the existing resizable split pane? (yes + what / no)
EOF
