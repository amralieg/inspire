# mdsquashr2: D-SQUASH

Step 1 outcome: origin/dev already satisfies the row; no code change needed.

Evidence (all read from origin/dev 85941850f):
- v1.5.3-rc.2 resolves to e80ada8d6 ("squash of the rc.2 lanes onto rc2/int"). It has exactly one parent (a2195c659), so `git rev-list --count a2195c659..e80ada8d6` is 1: the rc.2 content is one squash commit, following the rc.1 precedent.
- The lane commits named in REQ-336 (d0a9010fe..9236567df) are not objects in dev's history (`git cat-file` rejects 9236567df), so lane history never reached the pushed history.
- app/agent/tests/unit/ledger_leak_gate_test.py is first added by e80ada8d6 itself (`git log --diff-filter=A`), so no earlier commit carries its first publisher version.
- `node --test backend/test/noCompanyNames.test.js` from app/: pass 11, fail 0 on this tree (the release tree holds no denylisted name).
- Not checked: a literal `git log -p origin/rc2/int` grep. The remote rc2/int branch is not in the mirror, and the live ls-remote was rate-limited ("retry in 2min"). The denylist is SHA-256 digests only, so a readable-name grep of history was not run.
- Earlier brief mdsquash: no origin/scratch/c98_mdsquash branch exists; dev history has the related REQ-336 commits fafabc6db and 1c3b79c4d.

D-SQUASH NOT-WALKABLE (git-history property, no UI row) scratch/c98_mdsquashr2 e80ada8d6 satisfied on origin/dev by single-parent squash; noCompanyNames 11/11 pass.

Created nothing to delete (no App, job, alert, dashboard or Genie space).
DONE 34462cde2
