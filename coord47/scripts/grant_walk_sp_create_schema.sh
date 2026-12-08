#!/usr/bin/env bash
# For Amr (WS-CUJ-C, 2026-12-08). Unblocks MVP builds in the CUJ-C walks.
# Why: the Build MVP wizard creates the output schema with the signed-in person's own access
# (POST /api/inspire/implement/create-schema). The walk identity inspire_test_nonadmin
# (SP 7332c15d-aa7c-4a22-b18f-86b3d7e1f16f) holds only USE_CATALOG on inspire_kinds_rc7, so step 2 returns
# 403 "does not have CREATE SCHEMA on Catalog 'inspire_kinds_rc7'" (walk run 331376393455612, 09:24Z).
# Same privilege Amr gave the inspire-c47-upg SP for BUG-05 on 2026-12-07.
set -euo pipefail
PROFILE=my-uae
CATALOG=inspire_kinds_rc7
SP=7332c15d-aa7c-4a22-b18f-86b3d7e1f16f   # application id of SP inspire_test_nonadmin (walk identity)

echo "Signed in as $(databricks current-user me -p $PROFILE -o json | python3 -c 'import json,sys; print(json.load(sys.stdin)["userName"])') on profile $PROFILE"
echo "Current grants for $SP on catalog $CATALOG:"
databricks grants get catalog "$CATALOG" --principal "$SP" -p $PROFILE -o json || true

echo "About to: GRANT CREATE SCHEMA ON CATALOG $CATALOG TO \`$SP\`"
if [ "${1:-}" != "--yes" ]; then read -r -p "Proceed? [y/N] " a; [ "$a" = y ] || { echo "cancelled"; exit 1; }; fi

databricks grants update catalog "$CATALOG" -p $PROFILE \
  --json "{\"changes\":[{\"principal\":\"$SP\",\"add\":[\"CREATE_SCHEMA\"]}]}" >/dev/null

echo "Grants after the change:"
databricks grants get catalog "$CATALOG" --principal "$SP" -p $PROFILE -o json
