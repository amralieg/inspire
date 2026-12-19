# g1122 result (REQ-1122, High issue)

Row text (ledger.md of origin/dev, line 1434): a walk status relay ("walkinst1 WAITING; walkmvp1b BLOCKED: walk user lacks read grants on demo source schema, builder GRANT refused by safety check"). It names no product defect, code path or acceptance check; it records a walk blocked by a grant that the safety check refused.

Findings:
- git log origin/dev --grep REQ-1122: no commit names it. No code attempt exists.
- REQ-1287 (DONE): Amr answered the grant ask with "allow" for 0879/1122/1152, so the blocking grant was approved.
- REQ-1309 (relay): "REQ-1122 PASS" from walk593b. This is a relayed line; I did not re-walk it, so I do not count it as independent live proof.
- Not fixed in code: no root cause exists in the app to fix, so there is no fail-first test.
- NOT done: no live walk, no scratch App installed, nothing created (D-33: nothing to delete).

REQ-1122 DUPLICATE cbd61fded superseded by REQ-1287 (grant allowed) and REQ-1309 (PASS relayed); environment/grant block, no code defect; no independent live proof taken

DONE cbd61fded
