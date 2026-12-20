# Review c124g2 (REQ-483, REQ-041) code e5cbedd53, result head a9a8513a9, vs origin/dev

Verdict: APPROVE (1 Medium, test coverage; not blocking)

## What changed
- implementRoutes.js:1948: plan.summary.app_reads.tables[] now carries grants: I.appAccessPermission(gaps).statements. gaps always comes from newAppReadsGaps (inspireImplement.js:3693), so it is never undefined.
- ImplementWizard.jsx:2354: the unshareable-tables note now goes through the shared PlainMessage, which gets `copy` and `extra` = the grants with duplicates removed. That gives a plain sentence, the GRANT text under Details and "Copy what to send". Build stays enabled.
- TechnicalDetails.jsx PlainMessage: new `extra` lines are merged into details, without duplicates. Existing callers pass none, so nothing else changes.
- REQ-041: no code change (already on dev); a guard test was added.

## Tests (run here with Playwright chromium; base = origin/dev with the new test file)
- c124g2Refusal.ui.test.mjs: dev 1 pass (REQ-041 guard, already on dev, as declared) and 1 FAIL (REQ-483, 35 s timeout); branch 2/2 pass. The REQ-483 test fails before the change and passes after it. Confirmed.

## Findings
1. Medium, test-coverage, implementRoutes.js:1948. The only new backend behaviour (grants per table) has no test. The UI test intercepts /implement/plan and injects `grants` itself (c124g2Refusal.ui.test.mjs:28), so the test passes with the backend line reverted. Failing scenario: a later change drops or renames `grants`. Details then shows nothing to send and no test fails. Fix: a backend test on /api/inspire/implement/plan with one unshared table and a gap. Assert that summary.app_reads.tables[0].grants equals the GRANT statement and that the text has no '@'.

## Hygiene
No customer or workspace names (example.com addresses are built at run time). No local paths. No App deletes. dist is regenerated with hashed bundles only.
