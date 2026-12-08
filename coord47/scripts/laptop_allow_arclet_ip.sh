#!/usr/bin/env bash
# Run on Amr's LAPTOP (not the Arclet): my-adp, my-aws and my-gcp refuse the Arclet with
#   "Source IP address: 52.214.180.36 is blocked by Databricks IP ACL for workspace ..."
# This adds 52.214.180.36/32 to each workspace's IP access ALLOW list (label inspire-arclet), then reads it back.
# Note: 52.214.180.36 is the Arca egress (NAT) address, likely shared by other Arca boxes. A caller still needs a valid token.
# Idempotent: skips a workspace whose lists already contain the address. Undo: databricks ip-access-lists delete <id> -p <profile>
set -uo pipefail
IP=52.214.180.36/32
for P in ${PROFILES:-my-adp my-aws my-gcp}; do
  echo "== $P"
  if ! databricks current-user me -p "$P" >/dev/null 2>&1; then echo "   cannot reach $P from here either; skipped"; continue; fi
  lists=$(databricks ip-access-lists list -p "$P" -o json 2>/dev/null || echo '[]')
  if echo "$lists" | grep -q "${IP%/32}"; then echo "   already allowed, skipped"; else
    databricks ip-access-lists create -p "$P" --json "{\"label\":\"inspire-arclet\",\"list_type\":\"ALLOW\",\"ip_addresses\":[\"$IP\"]}" >/dev/null \
      && echo "   added $IP" || echo "   FAILED to add (are you workspace admin? is the ACL managed by another team?)"
  fi
  databricks ip-access-lists list -p "$P" -o json | python3 -c 'import json,sys
d=json.load(sys.stdin); d=d if isinstance(d,list) else d.get("ip_access_lists",[])
[print("  ", x.get("label"), x.get("list_type"), x.get("enabled"), x.get("ip_addresses")) for x in d]'
done
echo "Done. Tell coordinator 49; it re-checks the profiles from the Arclet."
