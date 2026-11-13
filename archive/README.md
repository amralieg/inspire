# Archive of local Inspire work (2026-11-13)

Release `archive-2026-11-13` in this repo holds everything from Amr's Mac that was not on GitHub when the coordinator stopped:

| Asset | What |
|---|---|
| `inspire-unpushed-branches.bundle` (171 MB) | git bundle of every local branch of `amralieg/inspire` with commits not on any remote: 89 heads, 236 commits. Secret-scanned with the Databricks gitleaks config: 0 leaks. |
| `worktree-patches.tgz` (7 MB) | uncommitted changes of 15 local worktrees, one `git diff --binary HEAD` patch each, named `<worktree>__on_<base sha>.patch`. Secret-scanned: 0 leaks. |

The branch list with tip SHA, unpushed commit count, date and subject is in `branches_table.md`.

## What matters in it

- All v1.5.3-rc.1 work (the rc13/* branches) is already on `amralieg/inspire` dev as the squash `1a6a6e12f` (its tree equals the integration head `f6d9ed597`). You do not need these branches for rc.1.
- Older branches (backup/*, kinds/*, v15/*, rc7/*, b2/*, scale-*, f658_*, measure-*, lane*, rd-*) are earlier experiments and backups. Some may hold work the ledger lists as "not on dev" (REQ-006, 069, 080, 081, 082, 083: commits 46d577e4d, 997c0a3dc, e437...). Check them there before rebuilding those features.
- `rc13/run-as-person` is the per-person jobs design Amr rejected (REQ-127 OUT). Do not land it.

## Restore

```
git clone https://github.com/amralieg/inspire && cd inspire
gh release download archive-2026-11-13 -R amralieg/inspire-ops
git bundle verify inspire-unpushed-branches.bundle
git fetch inspire-unpushed-branches.bundle 'refs/heads/*:refs/remotes/archive/*'
tar xzf worktree-patches.tgz   # apply a patch with: git checkout <base sha> && git apply worktree-patches/<name>.patch
```

Never push these branches to the public repo without a leak scan per branch; some commit messages name internal workspaces.
