# Review c124h3 (REQ-593d) code 4edff71e2, result head 556b09604, vs origin/dev

Verdict: CHANGES (1 High; the fixed path itself is correct)

## What changed
- implementRoutes.js:3501-3516 measuredYearlyOf/eligibleOf: the source columns and the eligible count are now read with P.personTokenOf(req). With no person token it returns null, and a refused read is caught as null, so no basis and no figure. personTokenOf (requestPerson.js:27) returns the forwarded person token, or req.dbToken only when that is not the App token, and '' otherwise. So this path never falls back to the App token. Confirmed.

## Tests (run here; base = origin/dev with the new test file)
- req593dSourceReadsAsUser.test.js: dev 0/4 (all 3 behaviour tests and the closing scan fail); branch 4/4. Fail-first confirmed. The builder's "0/3 on base" counted only the behaviour tests.

## Findings
1. High, security/data-correctness, implementRoutes.js:3433 -> estimateYearly:2890 and :2896. PUT /api/inspire/value/answers is an App-identity route (routePolicy owners(), identity 'app', so req.dbToken is the App principal). Unless the answer is manual or shape 2, it calls estimateYearly. That helper reads the source table's columns (2890) and runs the money sample over up to 100 source rows (2896) with req.dbToken, then saves the figure to the value ledger. Failing scenario: a launcher who cannot SELECT the source table saves Value at stake answers. The App principal reads the data, and a yearly figure derived from rows the person cannot see is stored and shown. The closing scan misses this because the source read sits in a helper outside the route body (the scan only looks inside app.get/post/put bodies). Fix: in estimateYearly, read with P.personTokenOf(req) and give no figure without it. This is what POST /value/estimate already gets through its personReads identity. Then make the scan follow helpers: flag any columnsStatement, eligibleSql or moneyYearlySampleSql read that uses req.dbToken in a function reachable from an 'app' route. Add a behaviour test: a PUT /value/answers with a person denied on the table saves no estimated figure, and no source read uses the App token.
   Not checked in depth: GET /value/estimates and /value/totals (tracked, App identity). /value/totals reaches measuredYearlyOf, which is fixed; /value/estimates was not traced.

## Root-tree checks on dev (asked)
A real dev defect. origin/dev tracks root folders reports/ and walks/ (5 files; the newest was added by a1374901f on 2026-12-14). repoRoot.test.js:35 asserts that the root holds only the allowed entries, so it fails on dev itself and on every branch cut from it.
Severity: Medium. No user-facing effect, but every backend suite on every branch carries known red tests, which hides a real failure in that file and makes "pass N, fail 7" counts unprovable. Fix: one chore commit on dev that moves the 5 files under app/walks/ (the same move as 091397ed0, REQ-1547). Deleting is not needed.

## Hygiene
Test data is generic (Acme, main.s.orders). No local paths. No App deletes.
