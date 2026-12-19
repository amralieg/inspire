h1123 REQ-1123 (value map tag width) result
Step 1: origin/dev dc1836acb already satisfies the row. Fix 24d4969e0 (ValueMap.jsx, valueMapTags.js, test/c66Wave812Labels.test.mjs) is an ancestor of origin/dev; valueMapTags.js has since been refined on dev.
Local check on this branch (= origin/dev dc1836acb): node --test frontend/test/c66Wave812Labels.test.mjs: 8 pass, 0 fail. The fail-first run (6 pass / 1 fail without the src change, 7/7 with) is recorded in c104w52r2s (d322a4163).
Live evidence from earlier builders (not re-walked by this session): c104w52r2s run 603132466226346 (my-gcp, rc.9, head 24d4969e0) PASS at 1440x900 and 1280x800, 0 console errors, no 4xx/5xx; wb05r5 d3e8b1a94 (on dev) run 440776690483464 PASS at both viewports.
No App, job or other asset created by this session, so D-33 cleanup is empty. No new install or serverless run submitted.
Not worked on: the ledger row still reads OPEN on dev; the coordinator should flip it to DONE.
REQ-1123 PASS dc1836acb dev already contains the fix; test 8/8 locally; live walks above
DONE dc1836acb
