REQ-593a ALREADY-ON-DEV f312095ec877a8f674ba57d6cfcac54679f1dd55 (origin/dev tip when checked)
REQ-593a ON-DEV: fix commits on dev e21f599ea (unreadable table never Accessible/tickable, names who to ask for SELECT), 5c8261d21, 68d8901df, 13eaa77b0 (merge C87-593A-REFUSAL); person-token metadata snapshot (backend/lib/metadataSnapshot.js) and the five-reason SP-token scan.
REQ-593a PASS tests (local, node --test, origin/dev tip): backend/test/req593aAllowedReasons.test.js 5/5 (debt list empty, must-fail cases red when a route is switched to the App token), backend/test/req593a_identity.test.js + req593ReadableTables.test.js 5/5 (10 pass, 0 fail across the three files); frontend/test/r593Access.test.mjs 3/3 pass; backend/test/noCompanyNames.test.js 11/11 pass.
REQ-593a NOT-RUN scripts/live_walk/test/walk593a.test.mjs: fails to load, module 'playwright' is not installed on this builder Arclet (environment, not a code failure); coordinator CI on serverless covers it.
REQ-593a NOT-WALKED live walk: no code change in this row; dev already carries the live-walk row (walk593a.mjs, walk593refusal.mjs).
No new test added: existing tests above already carry the must-fail and must-keep cases. No App, job, alert, dashboard or Genie space created. No app or agent change, so no notebook or frontend rebuild.
DONE 9cf5f9fed8b14d2d648370ec985dd2d058524e97
