#!/usr/bin/env bash
# C47-CUJ-A14 granted leg, v5 (c51). Replaces cuj_a14_granted.sh's setup: BROWSE is valid only on a catalog (privilege model 1.0), not on a schema.
# The walk SP gets BROWSE on catalog inspire_kinds_rc7 + USE SCHEMA on the temp schema, no SELECT: UC then lists the table as browse_only, the App shows it red with Request access.
# Run from amr_asks.sh:  WALK=<cuj-a worktree>/coord47/walk/cuj_a bash a14_c51.sh [--dry]
# --dry sends nothing. Without it ONE access-request email goes to Amr (marker ~/.c51/a14_sent blocks a second send). Every exit path revokes and drops (trap).
set -uo pipefail
P=my-uae; C=inspire_kinds_rc7; S=c47a_a14; T=$C.$S.probe; SP=7332c15d-aa7c-4a22-b18f-86b3d7e1f16f
DRY=0; [ "${1:-}" = "--dry" ] && DRY=1
[ -f "${WALK:-}/access.mjs" ] || { echo "WALK must point at coord47/walk/cuj_a of state/c47-cuj-a"; exit 1; }
WH=${WH:-$(databricks warehouses list -p $P -o json | python3 -c 'import json,sys;w=json.load(sys.stdin);r=[x for x in w if x.get("state")=="RUNNING"] or w;print(r[0]["id"])')}
sql() { databricks api post /api/2.0/sql/statements -p $P --json "{\"warehouse_id\":\"$WH\",\"wait_timeout\":\"50s\",\"statement\":\"$1\"}" | python3 -c 'import json,sys;d=json.load(sys.stdin);s=d["status"]["state"];print(s);sys.exit(0 if s=="SUCCEEDED" else 1)'; }
# v6 (c52): a CLI error must not look like "no privileges": print it and stop the script
eff() { local o; o=$(databricks grants get-effective table "$T" --principal "$1" -p $P -o json 2>&1) || { echo "ABORT, nothing sent: effective-grants read failed: $o" >&2; kill -TERM $$; }; echo "$o"; }
cateff() { databricks grants get-effective catalog $C --principal $SP -p $P -o json 2>&1; }
catgrants() { databricks grants get catalog $C --principal $SP -p $P -o json 2>/dev/null; }
HAD_BROWSE=0; ADDED=0
cleanup() {
  trap - EXIT; set +e
  echo "cleanup: revoke and drop"
  databricks grants update table "$T" -p $P --json "{\"changes\":[{\"principal\":\"$SP\",\"remove\":[\"SELECT\"]}]}" >/dev/null 2>&1
  if [ $ADDED = 1 ]; then databricks grants update catalog $C -p $P --json "{\"changes\":[{\"principal\":\"$SP\",\"remove\":[\"BROWSE\"]}]}" >/dev/null; fi
  sql "DROP SCHEMA IF EXISTS $C.$S CASCADE" >/dev/null
  echo "read-back: catalog $C walk SP privileges: $(catgrants | python3 -c 'import json,sys;print([p for a in json.load(sys.stdin).get("privilege_assignments",[]) for p in a["privileges"]])' 2>/dev/null)"
  if databricks schemas get $C.$S -p $P -o json >/dev/null 2>&1; then echo "read-back: schema $C.$S STILL EXISTS, drop it by hand"; else echo "read-back: schema $C.$S is gone"; fi
}
trap cleanup EXIT; trap 'exit 130' INT TERM
# a leftover schema from a failed run is dropped first
sql "DROP SCHEMA IF EXISTS $C.$S CASCADE" >/dev/null
catgrants | grep -q '"BROWSE"' && HAD_BROWSE=1
echo "1/5 create $T on warehouse $WH (walk SP already held catalog BROWSE: $HAD_BROWSE)"
sql "CREATE SCHEMA $C.$S COMMENT 'c47a CUJ-A14 granted-leg probe (temporary)'" || exit 1
sql "CREATE OR REPLACE TABLE $T AS SELECT * FROM VALUES (1,'a'),(2,'b'),(3,'c') AS t(id,label)" || exit 1
for PR in "$SP" "account users"; do
  if eff "$PR" | grep -qE '"(SELECT|ALL_PRIVILEGES|MODIFY|MANAGE)"'; then echo "ABORT, nothing sent: $PR can already read $T"; exit 1; fi
done
echo "   walk SP gets USE SCHEMA on the temp schema and BROWSE on catalog $C (until cleanup; no SELECT)"
databricks grants update schema $C.$S -p $P --json "{\"changes\":[{\"principal\":\"$SP\",\"add\":[\"USE_SCHEMA\"]}]}" >/dev/null || exit 1
[ $HAD_BROWSE = 1 ] || { ADDED=1; databricks grants update catalog $C -p $P --json "{\"changes\":[{\"principal\":\"$SP\",\"add\":[\"BROWSE\"]}]}" >/dev/null || exit 1; }
# v6 (c52): BROWSE may take a moment to show, and the table view may not list catalog BROWSE; retry 60 s, then accept BROWSE confirmed on the catalog. The no-read rule is unchanged.
for i in 1 2 3 4 5 6; do E=$(eff "$SP"); echo "$E" | grep -q '"BROWSE"' && break; sleep 10; done
echo "  walk SP effective on the table: $E" | tr -d '\n ' | cut -c1-300; echo
if echo "$E" | grep -qE '"(SELECT|ALL_PRIVILEGES|MODIFY|MANAGE)"'; then echo "ABORT, nothing sent: walk SP must hold no read privilege on the table"; exit 1; fi
if ! echo "$E" | grep -q '"BROWSE"'; then CE=$(cateff); echo "  walk SP effective on catalog $C: $(echo "$CE" | tr -d '\n ' | cut -c1-300)"
  echo "$CE" | grep -q '"BROWSE"' || { echo "ABORT, nothing sent: walk SP has no BROWSE on table or catalog"; exit 1; }; fi
# v7 (c52, b22): no read privilege may reach the walk SP through the schema either (groups/ownership), and give the App's UC listing 60 s to see the new table + BROWSE before the walk reads the row state
SE=$(databricks grants get-effective schema $C.$S --principal $SP -p $P -o json 2>&1) || { echo "ABORT, nothing sent: schema effective-grants read failed: $SE"; exit 1; }
if echo "$SE" | grep -qE '"(SELECT|ALL_PRIVILEGES|MODIFY|MANAGE)"'; then echo "ABORT, nothing sent: walk SP can read through schema $C.$S: $(echo "$SE" | tr -d '\n ' | cut -c1-300)"; exit 1; fi
TO=$(databricks schemas get $C.$S -p $P -o json | python3 -c 'import json,sys;print(json.load(sys.stdin).get("owner",""))'); [ "$TO" = "$SP" ] && { echo "ABORT, nothing sent: walk SP owns the temp schema"; exit 1; }
echo "   waiting 60 s for the App's catalog listing to see the new table"; sleep 60
poll() { databricks jobs get-run "$RUN" -p $P -o json | python3 -c 'import json,sys;d=json.load(sys.stdin)["state"];print(d.get("life_cycle_state"),d.get("result_state"))'; }
# v7d (c52, b39): the serverless task is RETRIED by Jobs (runs 368221640735, 636068622636299: attempt 0 sent, wrote WAITING, went red; attempt 1 reran into the SAME results folder, saw the row 'app', overwrote results.json with A14_NOT_SENT). live = the run has ONE task attempt and it is RUNNING; a second attempt or a finished one is never a walk waiting for a grant.
live() { databricks jobs get-run "$RUN" -p $P -o json | python3 -c 'import json,sys;t=json.load(sys.stdin).get("tasks",[]);sys.exit(0 if len(t)==1 and t[0]["state"].get("life_cycle_state")=="RUNNING" else 1)'; }
submit() { SUB=$(python3 "$WALK/submit_walk.py" access.mjs --no-wait "$@" | grep '^SUBMITTED ') || exit 1
  RUN=$(echo "${SUB#SUBMITTED }" | python3 -c 'import json,sys;print(json.load(sys.stdin)["run_id"])'); OUT=$(echo "${SUB#SUBMITTED }" | python3 -c 'import json,sys;print(json.load(sys.stdin)["out"])'); echo "   walk run $RUN, results $OUT"; }
rows() { databricks workspace export "$OUT/results.json" --format AUTO -p $P 2>/dev/null | python3 -c 'import json,sys
try: [print(r.get("rag"),r["id"],(r.get("detail") or r.get("error") or "")[:200]) for r in json.load(sys.stdin)["rows"]]
except Exception: print("  (no results.json)")'; }
if [ $DRY = 1 ]; then
  echo "2/5 DRY walk (presses, sends and grants nothing)"
  submit --label c47a_A14dry -- --cuj A14 --phase full --dry --table "$T"
  while :; do case "$(poll)" in TERMINATED*|INTERNAL_ERROR*|SKIPPED*) break;; esac; sleep 20; done
  rows
  if databricks workspace export "$OUT/results.json" --format AUTO -p $P 2>/dev/null | grep -q '"dry": *"A14_DRY_OK"'; then echo "A14_DRY_OK: safe to run the real one. Dry run id $RUN"; exit 0; fi
  echo "DRY FAILED: do NOT run the real one. Dry run id $RUN"; exit 1
fi
# v7b (c52): a marker left by a walk whose results say A14_NOT_SENT is stale (08:52Z run 259549141967634 ended A14_NOT_SENT but kept it): clear it
if [ -f ~/.c51/a14_sent ] && [ -f ~/.c51/a14_sent_out ] && databricks workspace export "$(cat ~/.c51/a14_sent_out)/results.json" --format AUTO -p $P 2>/dev/null | grep -q A14_NOT_SENT; then echo "   previous walk recorded A14_NOT_SENT: clearing the stale marker"; rm -f ~/.c51/a14_sent; fi
[ -f ~/.c51/a14_sent ] && [ ! -f ~/.c51/a14_sent_out ] && [ "$(cat ~/.c51/a14_sent)" = "2026-12-09T08:52:00Z" ] && databricks workspace export "/Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47a_A14_20261209T085200Z/results.json" --format AUTO -p $P 2>/dev/null | grep -q A14_NOT_SENT && { echo "   08:52Z walk recorded A14_NOT_SENT (no email): clearing the stale marker"; rm -f ~/.c51/a14_sent; }
mkdir -p ~/.c51; [ -f ~/.c51/a14_sent ] && { echo "a request was already sent $(cat ~/.c51/a14_sent): not sending a second email. Delete ~/.c51/a14_sent to allow it"; exit 1; }
echo "2/5 walk phase full: the walk SP sends ONE request to Amr, then waits up to 15 min for the grant"
date -u +%FT%TZ > ~/.c51/a14_sent
submit --label c47a_A14 -- --cuj A14 --phase full --table "$T" --wait-grant 900
GRANT=no
for i in $(seq 1 80); do
  case "$(poll)" in TERMINATED*|INTERNAL_ERROR*|SKIPPED*) echo "walk ended before the request was sent"; break;; esac
  R=$(databricks workspace export "$OUT/results.json" --format AUTO -p $P 2>/dev/null || true)
  if echo "$R" | grep -q A14_NOT_SENT; then echo "walk did NOT send the request: no grant"; break; fi
  if echo "$R" | grep -q A14_WAITING_FOR_GRANT; then GRANT=yes; break; fi
  sleep 15
done
[ -n "${OUT:-}" ] && echo "$OUT" > ~/.c51/a14_sent_out
[ $GRANT = yes ] || rm -f ~/.c51/a14_sent
# v7c (c52): re-check before granting: the walk must still be running, have recorded WAITING, and not NOT_SENT (13:43Z run granted although the walk ended A14_NOT_SENT)
if [ $GRANT = yes ]; then R=$(databricks workspace export "$OUT/results.json" --format AUTO -p $P 2>/dev/null || true)
  if echo "$R" | grep -q A14_NOT_SENT || ! echo "$R" | grep -q '"waiting": *"A14_WAITING_FOR_GRANT"' || ! live; then echo "   re-check: walk is not waiting for a grant (not sent or ended): no grant"; GRANT=no; rm -f ~/.c51/a14_sent; fi; fi
if [ $GRANT = yes ]; then
  echo "3/5 grant SELECT on the table to the walk SP"
  databricks grants update table "$T" -p $P --json "{\"changes\":[{\"principal\":\"$SP\",\"add\":[\"SELECT\"]}]}" >/dev/null
  databricks grants get table "$T" --principal "$SP" -p $P -o json
  echo "4/5 waiting for the walk to see the grant (Check Access Now every 30 s)"
  while :; do st=$(poll); case "$st" in TERMINATED*|INTERNAL_ERROR*|SKIPPED*) echo "walk $RUN: $st"; break;; esac; sleep 30; done
  rows
fi
databricks workspace export "$OUT/results.json" --format AUTO -p $P 2>/dev/null | grep -q A14_NOT_SENT && { rm -f ~/.c51/a14_sent; echo "   walk recorded A14_NOT_SENT: no email was sent, marker cleared"; }
echo "5/5 done; walk run $RUN, folder $OUT"
