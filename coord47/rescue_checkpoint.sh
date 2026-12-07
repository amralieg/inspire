#!/usr/bin/env bash
# Coordinator 47 rescue checkpoint. No LLM: keeps running if every session stops on a budget 403.
# Every INTERVAL s: (1) snapshot every git worktree/clone under ~/c47 and ~/workspace/{inspire,inspire-ops}
# (unpushed commits + uncommitted + untracked-not-ignored files) into refs/heads/rescue/c47/<name> on origin,
# as a fast-forward chain (never force); the session's own branch, index and working tree are untouched.
# (2) write coord47/checkpoint.md + RESCUE.md to inspire-ops branch state/c47-checkpoint.
set -u
INTERVAL=${INTERVAL:-900}
LOG=~/c47/rescue/checkpoint.log
CK=~/c47/rescue/ops   # private clone for the state branch
export GIT_TERMINAL_PROMPT=0
G=/usr/bin/git
id(){ $G -c user.name="inspire coordinator 47 checkpoint" -c user.email=16246309+amralieg@users.noreply.github.com "$@"; }
snap(){ # $1 = repo dir
  local d=$1 top name head br rtip tree c tmpidx msg
  top=$($G -C "$d" rev-parse --show-toplevel 2>/dev/null) || return 0
  $G -C "$top" remote get-url origin 2>/dev/null | grep -qE 'amralieg/inspire(-ops)?(\.git)?$' || return 0
  head=$($G -C "$top" rev-parse -q --verify HEAD) || return 0
  br=$($G -C "$top" rev-parse --abbrev-ref HEAD)
  name=$(echo "${top#$HOME/}" | tr '/ ' '__')
  repo=$($G -C "$top" remote get-url origin | sed -E 's#.*/##; s#\.git$##')
  tmpidx=$(mktemp); cp "$($G -C "$top" rev-parse --git-path index)" "$tmpidx" 2>/dev/null || true
  GIT_INDEX_FILE=$tmpidx $G -C "$top" add -A >/dev/null 2>&1
  tree=$(GIT_INDEX_FILE=$tmpidx $G -C "$top" write-tree 2>/dev/null); rm -f "$tmpidx"; [ -n "$tree" ] || return 0
  # skip when nothing is unpushed and the tree equals HEAD
  upstream=$($G -C "$top" rev-parse -q --verify "@{u}" 2>/dev/null || true)
  if [ "$tree" = "$($G -C "$top" rev-parse "HEAD^{tree}")" ] && { [ -n "$upstream" ] && [ -z "$($G -C "$top" rev-list "$upstream..HEAD" 2>/dev/null)" ]; }; then return 0; fi
  ref="rescue/c47/$name"
  rtip=$($G -C "$top" ls-remote origin "refs/heads/$ref" 2>/dev/null | cut -f1)
  if [ -n "$rtip" ]; then $G -C "$top" fetch -q origin "refs/heads/$ref" 2>/dev/null || rtip=""; fi
  [ -n "$rtip" ] && [ "$($G -C "$top" rev-parse "$rtip^{tree}" 2>/dev/null)" = "$tree" ] && return 0
  msg="chore: rescue snapshot of $name (branch $br at ${head:0:9}) $(date -u +%FT%TZ)

Co-authored-by: Isaac <no-reply@databricks.com>"
  if [ -n "$rtip" ]; then c=$(echo "$msg" | id -C "$top" commit-tree "$tree" -p "$rtip" -p "$head"); else c=$(echo "$msg" | id -C "$top" commit-tree "$tree" -p "$head"); fi
  if $G -C "$top" push -q origin "$c:refs/heads/$ref" >/dev/null 2>&1; then echo "$(date -u +%H:%MZ) $repo $ref ${c:0:9} (branch $br)" >> $LOG; echo "$repo|$ref|${c:0:9}|$br|$top" >> ~/c47/rescue/last_snaps.txt
  else echo "$(date -u +%H:%MZ) PUSH FAIL $repo $ref (branch $br)" >> $LOG; fi
}
state(){
  [ -d $CK/.git ] || $G clone -q https://github.com/amralieg/inspire-ops $CK
  cd $CK || return 0
  $G fetch -q origin
  if $G ls-remote --exit-code origin refs/heads/state/c47-checkpoint >/dev/null 2>&1; then $G checkout -q -B state/c47-checkpoint origin/state/c47-checkpoint; else $G checkout -q -B state/c47-checkpoint origin/state/coord47; fi
  mkdir -p coord47
  { echo "# Coordinator 47 checkpoint $(date -u +%FT%TZ)"; echo
    echo "Written every $((INTERVAL/60)) min by ~/c47/rescue/checkpoint.sh (no LLM). See RESCUE.md."; echo
    echo "## Heartbeat"; timeout 240 /usr/bin/python3.12 ~/workspace/inspire-ops/coord47/heartbeat.py --agents "see sessions below" --builders "-" --eta-green "see state.md" --eta-full "see state.md" --cost "see state.md" 2>&1 | tail -9; echo
    echo "## Integration and lane branches (inspire)"; $G -C ~/workspace/inspire fetch -q origin 2>/dev/null
    $G -C ~/workspace/inspire for-each-ref --sort=-committerdate --format='- %(refname:short) %(objectname:short) %(committerdate:iso8601) %(subject)' refs/remotes/origin/lane/c47_* refs/remotes/origin/int/rc11 refs/remotes/origin/main | head -80; echo
    echo "## State branches (inspire-ops)"; $G for-each-ref --format='- %(refname:short) %(objectname:short) %(committerdate:iso8601)' 'refs/remotes/origin/state/*'; echo
    echo "## Rescue snapshots (last per ref)"; [ -f ~/c47/rescue/last_snaps.txt ] && sort -t'|' -k2,2 -u ~/c47/rescue/last_snaps.txt | awk -F'|' '{print "- "$1" "$2" "$3" (from branch "$4")"}'; echo
    echo "## Live serverless runs (my-uae, inspire c47)"; timeout 60 databricks jobs list-runs --active-only -p my-uae -o json 2>/dev/null | python3 -c 'import json,sys; d=json.load(sys.stdin); d=d if isinstance(d,list) else d.get("runs",[]); [print("-",r["run_id"],r.get("run_name")) for r in d if "c47" in (r.get("run_name") or "")]' ; echo
    echo "## Coordinator state log (tail)"; $G show origin/state/coord47:coord47/state.md 2>/dev/null | tail -25
  } > coord47/checkpoint.md
  cp ~/c47/rescue/RESCUE.md coord47/RESCUE.md 2>/dev/null
  $G add coord47/checkpoint.md coord47/RESCUE.md
  id commit -qm "docs: c47 checkpoint $(date -u +%FT%TZ)

Co-authored-by: Isaac <no-reply@databricks.com>" >/dev/null 2>&1
  $G push -q origin state/c47-checkpoint >/dev/null 2>&1 && echo "$(date -u +%H:%MZ) state checkpoint $($G rev-parse --short HEAD)" >> $LOG || echo "$(date -u +%H:%MZ) STATE PUSH FAIL" >> $LOG
}
once(){
  for d in ~/workspace/inspire ~/workspace/inspire-ops $(find ~/c47 -maxdepth 5 \( -name .git -type d -o -name .git -type f \) -not -path '*/node_modules/*' -not -path "$CK/*" 2>/dev/null | xargs -r -n1 dirname); do snap "$d"; done
  for wt in $($G -C ~/workspace/inspire worktree list --porcelain 2>/dev/null | awk '/^worktree /{print $2}'); do snap "$wt"; done
  state
}
[ "${1:-}" = once ] && { once; exit 0; }
echo "$(date -u +%H:%MZ) checkpoint loop start pid $$ interval ${INTERVAL}s" >> $LOG
while true; do once; sleep $INTERVAL; done
