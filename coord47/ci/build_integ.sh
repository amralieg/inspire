#!/usr/bin/env bash
# build_integ.sh <queue.tsv> <base ref> <worktree> <branch>: cherry-pick READY lanes in queue order onto base.
# PICK ONLY notes in the evidence column are honoured; commits already present (patch-id) are skipped; conflicts only in generated
# files resolve to HEAD (regen rebuilds them); any source conflict aborts that lane (recorded in SKIPPED).
set -uo pipefail
Q=$1; BASE=$2; WT=$3; BR=$4
GEN='^(app/frontend/dist/|app/agent/agent/app_shell/app_shell\.b64$|app/agent/agent/[^/]*\.ipynb$|app/[^/]*\.ipynb$|app/inspire_lib\.py$|app/agent/agent/app_shell/web/dist/)'
G="git -C $WT -c user.name=inspire\ coordinator\ 50 -c user.email=16246309+amralieg@users.noreply.github.com"
[ -d $WT ] || ACK_ARCLET_WORKTREE_DATA_LOSS=1 git -C ~/workspace/inspire worktree add -q -B $BR $WT $BASE; git -C $WT config gc.auto 0 && git -C $WT config maintenance.auto false
: > $WT/../picked.txt; : > $WT/../skipped.txt
grep -P '\tREADY\t' $Q | while IFS=$'\t' read -r lane sha owner status ev regen; do
  [ "$sha" = "-" ] && continue
  full=$(git -C $WT rev-parse --verify -q "$sha^{commit}") || { echo "$lane $sha UNRESOLVED" >> $WT/../skipped.txt; continue; }
  picks=$(echo "$ev" | grep -oP 'PICK \K[0-9a-f +]+(?= ONLY)' | tr '+' ' ')
  if [ -n "$picks" ]; then commits=$(for p in $picks; do git -C $WT rev-parse $p; done); else commits=$(git -C $WT rev-list --reverse --no-merges $BASE..$full); fi
  for c in $commits; do
    # skip if an equal patch is already on HEAD
    if git -C $WT cherry HEAD $c $c~1 2>/dev/null | grep -q "^- "; then continue; fi
    if git -C $WT merge-base --is-ancestor $c HEAD; then continue; fi
    if eval $G cherry-pick -x --allow-empty --keep-redundant-commits $c >/dev/null 2>&1; then echo "$lane $c" >> $WT/../picked.txt; continue; fi
    conf=$(git -C $WT diff --name-only --diff-filter=U)
    if [ -n "$conf" ] && ! echo "$conf" | grep -vqE "$GEN"; then
      for f in $conf; do git -C $WT checkout --ours -- "$f" && git -C $WT add -- "$f"; done
      eval $G -c core.editor=true cherry-pick --continue >/dev/null 2>&1 && echo "$lane $c (generated conflict -> HEAD)" >> $WT/../picked.txt && continue
    fi
    git -C $WT cherry-pick --abort 2>/dev/null; echo "$lane $c CONFLICT: $(echo $conf | tr '\n' ' ')" >> $WT/../skipped.txt; break
  done
done
echo "picked $(wc -l < $WT/../picked.txt), skipped:"; cat $WT/../skipped.txt
