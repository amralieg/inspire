#!/usr/bin/env bash
# C47-CUJ-C-F02: the Build preflight refuses because App inspire-rc2g-uae's service principal lacks READ METADATA on the walk data.
# The App reads the table's ABAC policies (GET /api/2.1/unity-catalog/policies/table), which needs READ METADATA. BROWSE, MANAGE and
# ALL PRIVILEGES do not confer it (app/backend/lib/implementNeeds.js). Today the SP holds only SELECT, inherited from the schema.
# Equivalent SQL: GRANT READ METADATA ON SCHEMA inspire_kinds_rc7.c47_walk TO `2b2934d4-dc9f-4b87-9444-27cc4b82cc01`
# Unblocks: T-E2E-04..06 (Build MVP, MVP job runs, generated App opens) and the CUJ-C Build walks.
# Run by Amr:  bash ~/workspace/inspire-ops/coord47/scripts/grant_app_read_metadata.sh   (add --yes to skip the prompt)
set -euo pipefail
PROFILE=my-uae
SCHEMA=inspire_kinds_rc7.c47_walk
SP=2b2934d4-dc9f-4b87-9444-27cc4b82cc01   # application id of App inspire-rc2g-uae's service principal

echo "Signed in as $(databricks current-user me -p $PROFILE -o json | python3 -c 'import json,sys; print(json.load(sys.stdin)["userName"])') on profile $PROFILE"
echo "Current grants for $SP on schema $SCHEMA:"
databricks grants get schema "$SCHEMA" --principal "$SP" -p $PROFILE -o json || true

echo "About to: GRANT READ METADATA ON SCHEMA $SCHEMA TO \`$SP\`"
if [ "${1:-}" != "--yes" ]; then read -r -p "Proceed? [y/N] " a; [ "$a" = y ] || { echo "cancelled"; exit 1; }; fi

databricks grants update schema "$SCHEMA" -p $PROFILE \
  --json "{\"changes\":[{\"principal\":\"$SP\",\"add\":[\"READ_METADATA\"]}]}" >/dev/null

echo "Grants after the change:"
databricks grants get schema "$SCHEMA" --principal "$SP" -p $PROFILE -o json
