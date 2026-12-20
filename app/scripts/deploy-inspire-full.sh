#!/usr/bin/env bash
# Install a local build: build a release, import inspire_installer.py, manifest.json, inspire-app.zip and inspire-assets.tar into
# /Workspace/Users/<you>/inspire-install, then run the installer there once as a serverless job, offline from those files.
#
# Prereqs: Databricks CLI, .env with DATABRICKS_HOST + DATABRICKS_TOKEN (or DATABRICKS_CONFIG_PROFILE with valid auth).
# Needs: INSPIRE_ASSETS_DIR (the agent assets folder with its manifest.json), INSPIRE_WAREHOUSE_ID, INSPIRE_CATALOG.
# Optional: INSPIRE_APP_NAME (default inspire-ai).
#
# Usage: npm run deploy -- --tag v1.4.0-rc.1      (or INSPIRE_RELEASE_TAG=v1.4.0-rc.1 npm run deploy)
#   --tag     the release tag stamped into the installer; it must name the version the build carries (the installer is pinned
#             to its own tag, never "latest"). Required.
#
# Large files: workspace import refuses a file over 50 MB (INSPIRE_IMPORT_LIMIT_BYTES overrides the limit). Such a file (the assets
#   tar is about 350 MB) is copied to INSPIRE_STAGE_VOLUME, a Unity Catalog volume folder like /Volumes/<catalog>/<schema>/<volume>/<dir>
#   that you can write, and a short serverless run copies it from there to the installer folder. Required only when a file is large.
#
# Package registries: the frontend build runs npm with npm_config_replace_registry_host=always (default here), so a lockfile that
#   names the public registry host is fetched through the registry npm is configured with. INSPIRE_ASSETS_PYPI (the PyPI JSON base
#   the asset build reads) defaults to the host of pip's configured index. Set either one to override; no host is built in.
set -euo pipefail

TAG="${INSPIRE_RELEASE_TAG:-}"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --tag) [[ $# -ge 2 ]] || { echo "--tag needs a release tag, for example v1.4.0-rc.1"; exit 2; }; TAG="$2"; shift 2 ;;
    --tag=*) TAG="${1#--tag=}"; shift ;;
    *) echo "Unknown argument: $1 (the only one is --tag <release tag>)"; exit 2 ;;
  esac
done
if [[ ! "$TAG" =~ ^v[0-9]\.[0-9]\.[0-9](-rc\.[0-9]+)?$ ]]; then
  echo "Pass the release tag of this build: --tag v1.4.0-rc.1 (or INSPIRE_RELEASE_TAG). Got: '${TAG}'."
  exit 2
fi

APP_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
INSTALLER_ROOT="$(cd "$APP_ROOT/.." && pwd)"
cd "$APP_ROOT"

if [[ -f "$APP_ROOT/.env" ]]; then
  set -a
  # shellcheck source=/dev/null
  source "$APP_ROOT/.env"
  set +a
elif [[ -f "$INSTALLER_ROOT/.env" ]]; then
  set -a
  # shellcheck source=/dev/null
  source "$INSTALLER_ROOT/.env"
  set +a
fi

if [[ -n "${DATABRICKS_CONFIG_PROFILE:-}" ]]; then
  DB=( databricks -p "$DATABRICKS_CONFIG_PROFILE" )
else
  DB=( databricks )
fi

if [[ -z "${DATABRICKS_CONFIG_PROFILE:-}" && ( -z "${DATABRICKS_HOST:-}" || -z "${DATABRICKS_TOKEN:-}" ) ]]; then
  echo "Set DATABRICKS_HOST + DATABRICKS_TOKEN in .env, or set DATABRICKS_CONFIG_PROFILE."
  exit 1
fi
: "${INSPIRE_ASSETS_DIR:?Set INSPIRE_ASSETS_DIR to the agent assets folder that holds manifest.json}"
: "${INSPIRE_WAREHOUSE_ID:?Set INSPIRE_WAREHOUSE_ID to the SQL warehouse id the installer uses}"
: "${INSPIRE_CATALOG:?Set INSPIRE_CATALOG to the catalog that holds the _inspire schema}"

export npm_config_replace_registry_host="${npm_config_replace_registry_host:-always}"
if [[ -z "${INSPIRE_ASSETS_PYPI:-}" ]]; then
  PIP_INDEX="$(pip3 config get global.index-url 2>/dev/null || true)"
  if [[ -n "${PIP_INDEX%/simple*}" ]]; then export INSPIRE_ASSETS_PYPI="${PIP_INDEX%/simple*}"; fi
fi

RELEASE_DIR="$APP_ROOT/dist/release"
echo "==> 1) Build release $TAG into $RELEASE_DIR"
rm -rf "$RELEASE_DIR"
python3 "$APP_ROOT/installer/release.py" build --assets "$INSPIRE_ASSETS_DIR" --out "$RELEASE_DIR" --tag "$TAG"

# REQ-1534: submit a one-time run and wait for it; a killed script (TERM, INT) or any exit before the run ends cancels it instead of leaving it consuming compute.
# The submit answer goes to RUN_ANSWER first, so a signal between the answer and RUN_IN_FLIGHT still finds the run id; a failed cancel is printed.
RUN_IN_FLIGHT=""
RUN_ANSWER="$(mktemp)"
in_flight_id() { if [ -n "$RUN_IN_FLIGHT" ]; then echo "$RUN_IN_FLIGHT"; elif [ -s "$RUN_ANSWER" ]; then python3 -c "import json, sys; print(json.load(open(sys.argv[1]))['run_id'])" "$RUN_ANSWER" 2>/dev/null; fi; }
cancel_in_flight_run() { local rid; rid="$(in_flight_id)"; if [ -n "$rid" ]; then "${DB[@]}" jobs cancel-run "$rid" >/dev/null 2>&1 || echo "cancel of run $rid failed: cancel it with: databricks jobs cancel-run $rid" >&2; fi; rm -f "$RUN_ANSWER"; }
trap cancel_in_flight_run EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
submit_and_wait() {  # $1 = request json file, $2 = timeout in seconds
  local rid state deadline=$((SECONDS + $2))
  "${DB[@]}" jobs submit --json "@$1" --no-wait -o json > "$RUN_ANSWER"
  rid="$(python3 -c "import json, sys; print(json.load(open(sys.argv[1]))['run_id'])" "$RUN_ANSWER")"
  RUN_IN_FLIGHT="$rid"
  while :; do
    state="$("${DB[@]}" jobs get-run "$rid" -o json | python3 -c "import json, sys; s = json.load(sys.stdin)['state']; print(s.get('life_cycle_state', ''), s.get('result_state', ''))")"
    case "$state" in
      TERMINATED*|SKIPPED*|INTERNAL_ERROR*) break ;;
    esac
    if [ "$SECONDS" -ge "$deadline" ]; then echo "run $rid did not finish in $2 s"; return 1; fi
    sleep 15
  done
  RUN_IN_FLIGHT=""; : > "$RUN_ANSWER"
  if [ "$state" = "TERMINATED SUCCESS" ]; then return 0; fi
  echo "run $rid ended: $state"; return 1
}

USER_EMAIL="$( "${DB[@]}" current-user me -o json | python3 -c "import json,sys; print(json.load(sys.stdin)['userName'])")"
FOLDER="/Workspace/Users/${USER_EMAIL}/inspire-install"
STAGED=()
SETTINGS="$(mktemp)"
python3 -c "import json, os, sys; json.dump({k: v for k, v in {'warehouse_id': os.environ['INSPIRE_WAREHOUSE_ID'], 'catalog': os.environ['INSPIRE_CATALOG'], 'app_name': os.environ.get('INSPIRE_APP_NAME', '')}.items() if v != ''}, open(sys.argv[1], 'w'))" "$SETTINGS"
OFFLINE_INSTALLER="$(mktemp)"
python3 -c "import sys; text = open(sys.argv[1], encoding='utf-8').read(); text.count('INTERNET_BLOCKED = False') == 1 or sys.exit('INTERNET_BLOCKED = False is not in the installer exactly once'); open(sys.argv[2], 'w', encoding='utf-8').write(text.replace('INTERNET_BLOCKED = False', 'INTERNET_BLOCKED = True'))" "$RELEASE_DIR/inspire_installer.py" "$OFFLINE_INSTALLER"

echo "==> 2) Import the installer (INTERNET_BLOCKED = True, so it installs this build), manifest.json, inspire-app.zip and inspire-assets.tar into $FOLDER"
"${DB[@]}" workspace delete "$FOLDER" --recursive || true
"${DB[@]}" workspace mkdirs "$FOLDER"
"${DB[@]}" workspace import "$FOLDER/inspire_installer" --file "$OFFLINE_INSTALLER" --format SOURCE --language PYTHON --overwrite
rm -f "$OFFLINE_INSTALLER"
"${DB[@]}" workspace import "$FOLDER/inspire_installer_test.json" --file "$SETTINGS" --format RAW --overwrite
rm -f "$SETTINGS"
for name in manifest.json inspire-app.zip inspire-assets.tar; do
  if (( $(wc -c < "$RELEASE_DIR/$name") > ${INSPIRE_IMPORT_LIMIT_BYTES:-52428800} )); then
    : "${INSPIRE_STAGE_VOLUME:?$name is over the 50 MB workspace import limit: set INSPIRE_STAGE_VOLUME to a volume folder (/Volumes/<catalog>/<schema>/<volume>/<dir>) you can write}"
    "${DB[@]}" fs cp "$RELEASE_DIR/$name" "dbfs:${INSPIRE_STAGE_VOLUME%/}/$name" --overwrite
    STAGED+=( "$name" )
    continue
  fi
  "${DB[@]}" workspace import "$FOLDER/$name" --file "$RELEASE_DIR/$name" --format RAW --overwrite
done

if (( ${#STAGED[@]} )); then
  echo "==> 2b) Copy ${STAGED[*]} from ${INSPIRE_STAGE_VOLUME%/} into $FOLDER (a serverless run; the import API refuses them)"
  STAGE_NOTEBOOK="$(mktemp)"
  cat > "$STAGE_NOTEBOOK" <<'PY'
# Databricks notebook source
import os, shutil
source, target = dbutils.widgets.get("source"), dbutils.widgets.get("target")
for name in dbutils.widgets.get("names").split(","):
    shutil.copyfile(os.path.join(source, name), os.path.join(target, name))
    print(name, os.path.getsize(os.path.join(target, name)))
PY
  "${DB[@]}" workspace import "$FOLDER/inspire_stage_files" --file "$STAGE_NOTEBOOK" --format SOURCE --language PYTHON --overwrite
  rm -f "$STAGE_NOTEBOOK"
  STAGE_JSON="$(mktemp)"
  python3 -c "import json, sys; json.dump({'run_name': 'inspire-stage-files', 'tasks': [{'task_key': 'stage', 'notebook_task': {'notebook_path': sys.argv[2], 'base_parameters': {'source': sys.argv[3], 'target': sys.argv[4], 'names': sys.argv[5]}}, 'environment_key': 'default', 'max_retries': 0}], 'environments': [{'environment_key': 'default', 'spec': {'client': '2'}}]}, open(sys.argv[1], 'w'))" "$STAGE_JSON" "$FOLDER/inspire_stage_files" "${INSPIRE_STAGE_VOLUME%/}" "$FOLDER" "$(IFS=,; echo "${STAGED[*]}")"
  submit_and_wait "$STAGE_JSON" 1200
  rm -f "$STAGE_JSON"
fi

echo "==> 3) Run the installer once as a serverless job"
SUBMIT_JSON="$(mktemp)"
python3 -c "import json, sys; json.dump({'run_name': 'inspire-installer', 'tasks': [{'task_key': 'installer', 'notebook_task': {'notebook_path': sys.argv[2]}, 'environment_key': 'default', 'max_retries': 0, 'disable_auto_optimization': True}], 'environments': [{'environment_key': 'default', 'spec': {'client': '2'}}]}, open(sys.argv[1], 'w'))" "$SUBMIT_JSON" "$FOLDER/inspire_installer"
# C93-CLEANUP-COLLISION: record the App name this machine installs before the job is submitted.
python3 "$APP_ROOT/scripts/live_walk/owned_cleanup.py" --ledger "${INSPIRE_CLEANUP_LEDGER:-$APP_ROOT/dist/owned_cleanup_ledger.txt}" --record "${INSPIRE_APP_NAME:-inspire-ai}"
submit_and_wait "$SUBMIT_JSON" 2700
rm -f "$SUBMIT_JSON"

echo ""
echo "==> Done. When the run succeeds: Compute, Apps, ${INSPIRE_APP_NAME:-inspire-ai}."
