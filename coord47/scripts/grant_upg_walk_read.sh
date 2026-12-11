#!/usr/bin/env bash
# Optional (C47-BUG-05 / REQ-UPG-01): let the scratch upgrade App read the walk tables, same grants inspire-rc2g-uae's SP has.
# SQL: GRANT USE SCHEMA, SELECT ON SCHEMA inspire_kinds_rc7.c47_walk TO `f3957f98-51ce-4613-8448-42e01ba084e6`
# Run: bash ~/c47/scripts/grant_upg_walk_read.sh
set -euo pipefail
P=my-uae; S=inspire_kinds_rc7.c47_walk; SP=f3957f98-51ce-4613-8448-42e01ba084e6
echo "before:"; databricks grants get schema "$S" --principal "$SP" -p $P -o json || true
databricks grants update schema "$S" -p $P --json "{\"changes\":[{\"principal\":\"$SP\",\"add\":[\"USE_SCHEMA\",\"SELECT\"]}]}" >/dev/null
echo "after:"; databricks grants get schema "$S" --principal "$SP" -p $P -o json
