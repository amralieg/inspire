#!/bin/sh
# Usage: run_c135h5_walks.sh <session_id> [<generated App URL for REQ-1202>]
# Submits the four row walks to my-aws ONE AT A TIME (never parallel on one use case) against the installed scratch App.
# Needs a session with >= 4 use cases (1431 desktop uc0, 1431 laptop uc1, 1253 desktop nth2, 1253 laptop nth3); 1389 only reads.
# Prints one "<REQ> <viewport> <run_id>" line per submit; screenshots are named by REQ id in each run's shots/ folder.
set -e
S="$1"; GEN="$2"
APP=https://inspire-walk-c134w1-7474654331476930.aws.databricksapps.com
SP=e8fc3f2e-b2ef-4dd6-8ab4-46c604484bde
BASE=/Workspace/Users/amr.ali@databricks.com/walks/c135h5
cd "$(dirname "$0")"
sub() { python3 submit_walk.py --profile my-aws --app "$APP" --base "$BASE" --grant-app-sp "$SP" "$@"; }
sub walk1389.mjs c135h5w1389 --session "$S" --runs 3
sub walk1431.mjs c135h5w1431d --session "$S" --uc 0 --viewport desktop
sub walk1431.mjs c135h5w1431l --session "$S" --uc 1 --viewport laptop
sub walk1253r04.mjs c135h5w1253d --session "$S" --nth 2 --viewport desktop
sub walk1253r04.mjs c135h5w1253l --session "$S" --nth 3 --viewport laptop
[ -n "$GEN" ] && sub walk527.mjs c135h5w1202 --genapp "$GEN" || echo "REQ-1202 BLOCKED: no generated App URL"
