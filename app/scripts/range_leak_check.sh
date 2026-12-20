#!/usr/bin/env bash
# REQ-336: refuse a push, merge or release whose commit range carries a private name in any commit message or patch,
# even one a later commit removed. Usage (run inside the git checkout): range_leak_check.sh [UPSTREAM..HEAD]  (default origin/dev..HEAD)
# Needs INSPIRE_LEDGER_PRIVATE_NAMES (the private names file); without it the check fails closed.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
exec python3 "$here/ledger_publish.py" --check-range "${1:-origin/dev..HEAD}"
