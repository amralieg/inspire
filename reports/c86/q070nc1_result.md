REQ-070 desktop-1440x900 BLOCKED not walkable: the row is a CI-green check, not a screen; proof is a green dev CI run
REQ-070 laptop-1280x800 BLOCKED not walkable: same reason
REQ-070 goldens PASS reqAud01dValueGoldens + reqAud01dDiscoverRows + noCompanyNames 19/19 locally; embed.py check current; bundle leaves no diff; commit d9381c857 (routes now emit assumed flag and row facts; fixtures, app_shell.b64 and notebooks regenerated with the repo's chain)
REQ-070 g4-focusJourney PASS 18/18 locally (CI fail 1/6 on run 50337176236 is load-flaky, did not reproduce)
REQ-070 appReads PASS not reproducible: appReads.test.js 21/21 pass x3 on branch head 95c92ec85 (incl. 'must-exclude' and 'REQ-418'); with implementTableReads + noCompanyNames 49/49; cmp notebooks ok; bundle leaves no diff. No test edited. Stale-body blocker from q070n does not occur (needs app+frontend npm ci, which q070n lacked: without them the file fails to load).
REQ-418 PASS same run: 'Check again reads as the App with no person sign-in, and Grant needs the person's own sign-in' passes (appReads 21/21)
Not worked: Medium and below; serverless node suites (CI hold D-G13-14); python suite. Node proof = GitHub CI run on this branch (cited below once complete).
WAITING 50455235530 github-ci(amralieg/inspire, ci.yml on scratch/c98_q070nc1 @ca365e1f5) when green cite its backend-suite counts here, set REQ-070 and REQ-418 DONE <sha>; if appReads fails there, record the raw failing assertion and the run id
