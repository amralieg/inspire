# audit006 (REQ-006): everything Cursor worked on is merged
dev tip audited: 216e52f090. Method: git log --all with author, committer and trailers grepped for cursor; remote branches and tags by name; per-commit added-line match against origin/dev (git cherry shows all "+" because dev took the work as a squash).

Finding: 0 of ~17,000 commits carry a Cursor author, committer or Co-authored-by (authors are amralieg, coordinators, amr.ali). Cursor work is identifiable only by branch name and ledger rows. 2 remote branches and 0 tags are named cursor.

| Cursor branch | Status | Evidence |
|---|---|---|
| origin/rc7/cursor-port (12 commits, 49 files) | merged (dev 87546a08c8, "rc.7 lands every rc.7 lane on dev as one change", an ancestor of dev) | per-commit added lines on dev: 13/15, 1/1, 2/2, 1/1, 91/108, 45/51, 31/43, 106/117, 50/53, 3/7. Features present on dev: getListed helper, "Search the rows" box. Misses are lines edited later on dev, plus generated notebook, bundle and shell copies (0/2, 0/3), which dev regenerated. |
| origin/v15/rc7-cursor-port (3 commits, 18 files) | merged (dev 87546a08c8) | 50/56, 17/23, 3/8 added lines on dev. Same commits as rc7/cursor-port (getListed, queue Work page chunk split, plan sibling-table warning). |

Totals: 2 merged, 0 not merged, of 2 Cursor branches. 0 of 0 tags.
No branch is a literal ancestor of dev; the 2 branches are merged by content through a squash, not by SHA.

## Ledger rows citing "Cursor work" (SHAs not branch-reachable from dev)
Of 9 SHAs cited in Cursor ledger rows, 3 are ancestors of dev and 6 are not.
| SHA | Row | Status |
|---|---|---|
| d760f3a79 | REQ-083 | merged by content: 27/27 added lines on dev (no SHA ancestry) |
| 16ce41ea90 | REQ-069 | merged by content as part of v15/rc7-cursor-port (3/6 added lines; rest are generated notebook or later edits) |
| 997c0a3dc | REQ-081 plan and forecast | UNVERIFIED, partial: 562/964 added lines on dev. Not proven merged; needs a reviewer. |
| e437b48f1 | REQ-083 feedback grants | UNVERIFIED, partial: 21/98 added lines on dev. Possibly reworked later. |
| 1dc9051e1, c38000ab0 | REQ-081 | merge commits (1 or 0 added lines): not auditable by lines |

Not done: no merged-ness check of the ~560 other "refs" the earlier sweep counted (I could not find that list in the repo); no cherry-pick or merge performed.

DONE c9f91c2802
