# merge9 result

Branch scratch/c86_merge9 on b136104de (c86_merge8 code head). Code head: 2f6b34abc3f1195d70a0d88658b5ff8f8dd64426

Merges (--no-ff, reports/ files dropped):
- b34bd5f20 fix406perm (REQ-406, REQ-407, REQ-408, REQ-409, REQ-1285): clean
- b0f6a071e REQ-608 demo bar cards: source files merged; dist conflicted (renamed hashed assets), so dist was rebuilt from the merged source
- 813ba9697 E2E-01 walk final button: clean (its report file dropped)

Regenerated: frontend build, embed write (shell pins unchanged), bundle (no diff). Both notebooks cmp equal, 5,896,755 bytes each (under 6,000,000), every code cell ast.parse OK (2 code cells).

Tests (fresh run on the merged tree):
- backend c33Fail1ReviewLaunch + implementRoutes + noCompanyNames: 101 pass, 0 fail
- frontend req825RunCheck403 + req608ShowcaseCards: 4 pass, 0 fail
- walkmvpstart (E2E-01): 2 pass, 0 fail; noCompanyNames rerun after last merge: 9 pass, 0 fail
- embed check: shell and notebook pins match

Not run: full CI (coordinator runs it on serverless). No live walk, no workspace changes.
DONE 2f6b34abc3f1195d70a0d88658b5ff8f8dd64426
