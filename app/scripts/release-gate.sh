#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [ -n "${RELEASE_VERSION:-}" ]; then
  { git tag --list "v${RELEASE_VERSION}-rc.*"; [ -z "${NEW_TAG:-}" ] || echo "$NEW_TAG"; } | sort -u | python3 one_rc_check.py
fi
if [ -n "${INSTALL_TARGETS:-}" ]; then
  python3 scratch_apps_check.py --allowed ${SCRATCH_APPS:?SCRATCH_APPS required with INSTALL_TARGETS} --targets $INSTALL_TARGETS
fi
if [ -n "${AMR_ASKS_FILE:-}" ] && [ -f "$AMR_ASKS_FILE" ]; then
  python3 amr_asks_check.py "$AMR_ASKS_FILE"
fi
