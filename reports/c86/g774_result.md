# g774 REQ-774 (Public data step: UN/World Bank/IMF/OECD/Eurostat series plus Marketplace path)
Step 1: origin/dev (032ed6416) already satisfies the row. Fix commits all on dev: 3471fdcc2 (Marketplace read in place, Public data sources card), 6cb9111d8 (card reachable on the market step, also for plans without economic factors), 4996fb67f (walker opens the card). No commit after 6cb9111d8 touches StepMacro.jsx, CalculateValueDialog.jsx, macroSources.js, backend/routes or components/value (git log 6cb9111d8..origin/dev on those paths is empty), so the walked code is the code on dev.
Prior live walk (builder c104w65r7, my-gcp serverless run 917355395439714, App build v1.6.2-rc.8 from 6cb9111d8, 0 console errors, 0 4xx/5xx, 1440x900 and 1280x800): "See the public data sources" opened, sources=6 marketplace=1 (desktop) / marketplace=4 (laptop), shots REQ-774_desktop.png and REQ-774_laptop.png. Evidence in reports/c86/c104w65r7_result.md at commit 7ef34b5be.
Tests here: req507MacroSources.test.js 8 pass 0 fail. c33Wz4Marketplace.test.js does not load on this worker (Cannot find module 'express', no npm install done); node suites go to GitHub CI per the serverless hold. Fail-first test for the fix: WZ4-H in c33Wz4PublicData.ui.test.mjs (4 pass 1 fail before, 5 pass after, per c104w65r7).
Not done by me: no new install or walk (no new code to prove; avoided a duplicate scratch App). No fix needed, so no new commit but this file. Ledger row still reads OPEN "not in RC2 scope"; the coordinator decides whether to flip it.
Created assets: none, nothing to delete (D-33).
Lines added/removed: src 0/0, tests 0/0.
REQ-774 PASS 032ed6416 prior walk run 917355395439714 (my-gcp, rc.8 from 6cb9111d8), code unchanged on dev since
DONE 032ed6416
