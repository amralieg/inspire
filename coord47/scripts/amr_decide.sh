#!/usr/bin/env bash
# Record Amr's answers for coordinator 47. No prompts (works through `!`). Coordinator 47 reads
# ~/c47/amr_decisions.jsonl at every heartbeat and acts on each new line.
#   bash ~/c47/scripts/amr_decide.sh list
#   bash ~/c47/scripts/amr_decide.sh <ID> <choice> [note...]
set -euo pipefail
LOG=~/c47/amr_decisions.jsonl
declare -A Q=(
  [TRI]="Branch triage session was refused by the Opus 5.5 safety classifier [cyber]. retry = you authorise one plain retry of the same brief on the same model | skip = leave the 330 unmerged branches untriaged"
  [BUG-03]="sqlStatements.test.js 'two reads in one request share one deadline' assumes the old flat 2 s poll. backoff = keep REQ-E2E-02 backoff, the test is updated to the new rule | oldtest = keep the test, revert to flat polling"
  [OPS-03]="MVP builder fills the failure-email field with the signed-in user (job on_failure email). keep = keep that default | none = default to no subscriber (decided test implementWizard.test.js:581 is updated)"
  [WALK-B1]="Data holds less history than a use case needs (Build then fails). block = Build disabled with the reason | shorten = the use case runs on the history it has, with a note"
  [CI-02]="Leak scan: the current scanner is the GitHub secret LEAK_SCAN_PY. <path> = path on this box to the current leak_scan.py (copied into the private inspire-ops CI folder) | advisory = keep the stale scanner as advisory only"
)
declare -A OK=([TRI]="retry skip" [BUG-03]="backoff oldtest" [OPS-03]="keep none" [WALK-B1]="block shorten" [CI-02]="advisory")
if [ "${1:-list}" = list ]; then
  for k in TRI BUG-03 OPS-03 WALK-B1 CI-02; do
    done_=$(grep -c "\"id\": \"$k\"" "$LOG" 2>/dev/null || true)
    printf '%-8s %s\n         %s\n' "$k" "$([ "${done_:-0}" -gt 0 ] && echo '[answered]' || echo '[open]')" "${Q[$k]}"
  done; exit 0
fi
ID=$1; CH=${2:?choice missing}; shift 2; NOTE="$*"
[ -n "${Q[$ID]:-}" ] || { echo "unknown id $ID (run: list)"; exit 2; }
if [ "$ID" = CI-02 ] && [ "$CH" != advisory ]; then
  [ -f "$CH" ] || { echo "no such file: $CH"; exit 2; }
  python3 -m py_compile "$CH" || { echo "not valid python: $CH"; exit 2; }
  mkdir -p ~/c47/private && cp "$CH" ~/c47/private/leak_scan.py && chmod 600 ~/c47/private/leak_scan.py
  CH="file:~/c47/private/leak_scan.py"
elif ! grep -qw -- "$CH" <<<"${OK[$ID]}"; then
  echo "choice for $ID must be one of: ${OK[$ID]}"; exit 2
fi
printf '{"ts": "%s", "id": "%s", "choice": "%s", "note": %s}\n' "$(date -u +%FT%TZ)" "$ID" "$CH" "$(python3 -c 'import json,sys; print(json.dumps(sys.argv[1]))' "$NOTE")" >> "$LOG"
echo "recorded: $ID = $CH"
