#!/usr/bin/env bash
# C47-BUG-05 / REQ-UPG-01: let the scratch upgrade App's service principal create its schema in inspire_kinds_rc7.
# Equivalent SQL: GRANT CREATE SCHEMA ON CATALOG inspire_kinds_rc7 TO `f3957f98-51ce-4613-8448-42e01ba084e6`
# Run by Amr: bash ~/c47/scripts/grant_upg_create_schema.sh   (add --yes to skip the prompt)
set -euo pipefail
PROFILE=my-uae
CATALOG=inspire_kinds_rc7
SP=f3957f98-51ce-4613-8448-42e01ba084e6   # application id of App inspire-c47-upg's service principal

echo "Workspace: $(databricks current-user me -p $PROFILE -o json | python3 -c 'import json,sys; print(json.load(sys.stdin)["userName"])') on profile $PROFILE"
echo "Current grants for $SP on catalog $CATALOG:"
databricks grants get catalog "$CATALOG" --principal "$SP" -p $PROFILE -o json || true

echo "About to: GRANT CREATE SCHEMA ON CATALOG $CATALOG TO \`$SP\`"
if [ "${1:-}" != "--yes" ]; then read -r -p "Proceed? [y/N] " a; [ "$a" = y ] || { echo "cancelled"; exit 1; }; fi

databricks grants update catalog "$CATALOG" -p $PROFILE \
  --json "{\"changes\":[{\"principal\":\"$SP\",\"add\":[\"CREATE_SCHEMA\"]}]}" >/dev/null

echo "Grants after the change:"
databricks grants get catalog "$CATALOG" --principal "$SP" -p $PROFILE -o json
