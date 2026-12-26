#!/usr/bin/env bash
# REQ-758: create the least-privilege test service principals for the 4-persona walk.
# Default is a DRY RUN that prints every databricks CLI command; add --apply to run them.
# Usage: create_walk_personas.sh --profile P --catalog C --schema S --warehouse W [--prefix walk] [--apply]
set -euo pipefail
PROFILE=""; PREFIX="walk"; CATALOG=""; SCHEMA=""; WH=""; APPLY=0
while [ $# -gt 0 ]; do
  case "$1" in
    --profile) PROFILE=$2; shift 2;; --prefix) PREFIX=$2; shift 2;; --catalog) CATALOG=$2; shift 2;;
    --schema) SCHEMA=$2; shift 2;; --warehouse) WH=$2; shift 2;; --apply) APPLY=1; shift;;
    *) echo "unknown arg $1" >&2; exit 2;;
  esac
done
for v in PROFILE CATALOG SCHEMA WH; do [ -n "${!v}" ] || { echo "missing --$(echo "$v" | tr A-Z a-z)" >&2; exit 2; }; done
[ "$APPLY" = 1 ] && echo "APPLY on profile $PROFILE" || echo "DRY RUN (add --apply to run) on profile $PROFILE"

run() { echo "+ ${*/#db/databricks --profile $PROFILE}"; [ "$APPLY" = 1 ] && "$@" >/dev/null; return 0; }
db() { databricks --profile "$PROFILE" "$@"; }
grants() { # grants <securable_type> <full_name> <principal-var> <privilege...>
  local type=$1 name=$2 who=$3; shift 3
  local privs; privs=$(printf '"%s",' "$@"); privs=${privs%,}
  run db grants update "$type" "$name" --json "{\"changes\":[{\"principal\":\"$who\",\"add\":[$privs]}]}"
}

# persona | UC on catalog | UC on schema | warehouse access
# installer: runs the workspace installer (creates its own schema, uses the warehouse)
# runner:    starts a run (reads and writes tables in the schema, uses the warehouse)
# creator:   creates the App or job from results (same as runner)
# viewer:    opens results only (read-only, no warehouse)
for persona in installer runner creator viewer; do
  name="$PREFIX-$persona"
  echo "# persona $name"
  if [ "$APPLY" = 1 ]; then
    id=$(db service-principals list --filter "displayName eq '$name'" -o json | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d[0]["applicationId"] if d else "")')
    [ -n "$id" ] || id=$(db service-principals create --display-name "$name" -o json | python3 -c 'import json,sys;print(json.load(sys.stdin)["applicationId"])')
  else
    id="<application-id-of-$name>"; echo "+ databricks --profile $PROFILE service-principals create --display-name $name"
  fi
  case "$persona" in
    installer) grants catalog "$CATALOG" "$id" "USE CATALOG" "CREATE SCHEMA"
               run db warehouses update-permissions "$WH" --json "{\"access_control_list\":[{\"service_principal_name\":\"$id\",\"permission_level\":\"CAN_USE\"}]}";;
    runner|creator)
               grants catalog "$CATALOG" "$id" "USE CATALOG"
               grants schema "$CATALOG.$SCHEMA" "$id" "USE SCHEMA" "SELECT" "MODIFY" "CREATE TABLE"
               run db warehouses update-permissions "$WH" --json "{\"access_control_list\":[{\"service_principal_name\":\"$id\",\"permission_level\":\"CAN_USE\"}]}";;
    viewer)    grants catalog "$CATALOG" "$id" "USE CATALOG"
               grants schema "$CATALOG.$SCHEMA" "$id" "USE SCHEMA" "SELECT";;
  esac
done
echo "done: $PREFIX-{installer,runner,creator,viewer}; delete with: databricks --profile $PROFILE service-principals delete <id>"
