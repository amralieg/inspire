#!/usr/bin/env bash
# C47-UPG-01 / REQ-UPG-01: the upgrade walk installs v1.6.0 on App inspire-c47-upg, seeds it, upgrades and re-walks. The seed step
# needs the walk service principal (inspire_test_nonadmin, 7332c15d-...) to run v1.6.0's notebook in Amr's home folder. Today it
# has only CAN_USE on the App and nothing on the folder. Pick ONE option:
#   b (default, narrower): CAN_RUN on workspace folder 3043451910924308 (the v1.6.0 install folder)
#   a: CAN_MANAGE on App inspire-c47-upg
#   c: don't run this; seed v1.6.0 once yourself in the browser and tell the coordinator
# Run by Amr:  bash ~/workspace/inspire-ops/coord47/scripts/grant_upg_seed.sh [b|a] [--yes]
set -euo pipefail
PROFILE=my-uae
SP=7332c15d-aa7c-4a22-b18f-86b3d7e1f16f   # application id of the walk SP inspire_test_nonadmin
FOLDER=3043451910924308
APP=inspire-c47-upg
OPT=${1:-b}; YES=${2:-}; [ "$OPT" = "--yes" ] && { OPT=b; YES=--yes; }

echo "Signed in as $(databricks current-user me -p $PROFILE -o json | python3 -c 'import json,sys; print(json.load(sys.stdin)["userName"])') on profile $PROFILE"
case "$OPT" in
  b) echo "About to: add CAN_RUN for $SP on folder $FOLDER"; what="folder";;
  a) echo "About to: add CAN_MANAGE for $SP on App $APP"; what="app";;
  *) echo "usage: $0 [b|a] [--yes]"; exit 2;;
esac
if [ "$YES" != "--yes" ]; then read -r -p "Proceed? [y/N] " a; [ "$a" = y ] || { echo "cancelled"; exit 1; }; fi

if [ "$what" = folder ]; then
  databricks permissions update directories "$FOLDER" -p $PROFILE \
    --json "{\"access_control_list\":[{\"service_principal_name\":\"$SP\",\"permission_level\":\"CAN_RUN\"}]}" >/dev/null
  databricks permissions get directories "$FOLDER" -p $PROFILE -o json
else
  databricks apps update-permissions "$APP" -p $PROFILE \
    --json "{\"access_control_list\":[{\"service_principal_name\":\"$SP\",\"permission_level\":\"CAN_MANAGE\"}]}" >/dev/null
  databricks apps get-permissions "$APP" -p $PROFILE -o json
fi
