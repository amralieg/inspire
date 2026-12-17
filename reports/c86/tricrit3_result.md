# tricrit3 triage against origin/dev e098fb28f (REQ-1454, REQ-1458)
Evidence is a local run of 3 backend test files (16/16 pass: valueAnchorReview, valueTune, c36GenOp) plus code grep. Frontend UI tests could not run here (Playwright Chromium not installed on this Arclet); the serverless CI run is the proof for them. No code changed, no App/job/alert/dashboard/Genie space created.
REQ-1068 NOT-CODE process directive (scale to 12 builders); row already says Done, nothing in the repo to fix
REQ-1085 NOT-CODE standing utilisation/target directive (14 slots, 463/463 features by 20 Dec); the code part (nine one-row walk scripts) is on dev at 17ea35f24; status is coordinator-owned
REQ-275 NOT-CODE 2PM 2026-11-13 test-build ask has passed; slow-lane triage already marked it OUT
REQ-1057 NOT-CODE one-off Haiku scout sweep instruction; no code
REQ-472 FIXED dev has anchor + review loop + business cap (5b9a4e944), factors-first dialog + "Calculating Value at Stake for <name>" title (valueLabels.js dialogTitleFor) + Value filter (7d155e008, 3f8e42065, FX-101 d66f65ff9); backend tests valueAnchorReview + valueTune pass locally (16/16 with c36GenOp). UI tests valueDialogReq472, resultsValueFilter not run here (no Chromium): confirm in serverless CI
REQ-578 FIXED dev retires Generate Use Cases (c36GenOp passes; notebook now "Discover Use Cases / Match Use Cases"), MatchResultsPanel shows per-piece requirement/status/confidence/evidence/gap with keep/drop/use-known-data choice (c33 wizard + c22339fcd, 61e1dd102); UI tests not run here (no Chromium): confirm in serverless CI
DONE d10bea187
