# gDSQUASH result

Step 1: origin/dev already satisfies D-SQUASH. D-SQUASH is a release-process DECISION (one squash commit of the final int2 tree for v1.5.3-rc.2, following the rc.1 precedent 1a6a6e12f), not product code.
- Tag v1.5.3-rc.2 = e80ada8d6 "agent: v1.5.3-rc.2: customer-install candidate, squash of the rc.2 lanes onto rc2/int".
- e80ada8d6 has exactly one parent (a2195c659), no merge, no lane commits between; it is an ancestor of origin/dev (cbd61fded). The earlier REQ-336 rows (fafabc6db, 1c3b79c4d) already recorded "satisfied by squash e80ada8d6".
- The rc2/int branch is not on the mirror or origin; the tag holds the squash, so no lane history was pushed.
- The scanner that greps history for customer names is a repository secret, so the name grep was not re-run here; the local node noCompanyNames test printed no result in this shell (not counted as evidence).

D-SQUASH PASS scratch/c98_gDSQUASH e80ada8d6 single-parent squash tag v1.5.3-rc.2, ancestor of origin/dev cbd61fded; NOT-WALKABLE (release history, no UI); no code change, no App/job created, nothing to delete.

DONE e80ada8d6
