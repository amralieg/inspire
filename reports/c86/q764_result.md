# q764 result (REQ-764, Medium feature)

REQ-764 FIXED 9510676c2 already on origin/dev, no new code needed. Landed by 24e351d04 (tiles coloured and ordered green/blue/yellow/red), 90e09bbff (boxes render again), bef8cdba1 (Match box status follows the scored verdict), 4072b50d3 and 46cd00a55 (tests). Code: app/frontend/src/components/match/MatchMonitorBoxes.jsx (one tile per typed use case, TONE yellow/green/blue/red, RANK sort matched < partly matched < matching/waiting < not matched, 15 s poll re-sorts live).
REQ-764 PASS 9510676c2 test app/frontend/test/ui/c59_ft06a_req764_live_resort.ui.test.mjs run locally on this branch (headless browser, mocked backend): 1 of 1 pass; 4 yellow tiles, then re-sorted live with no reload to 4,3,2,1 = green, blue, yellow, red. Local single-file run only; no GitHub CI run was green to cite (dev run 50449055194 was still queued, the four before it cancelled or failed).
REQ-764 NOT-WALKABLE live install walk not done: the row needs a real Match run with a mix of verdicts, which cannot finish in this 3600 s budget, and the serverless node suites are on hold (D-G13-14). The browser test above is the proof. No App, job, alert, dashboard or Genie space was created, so nothing to delete (D-33).
Not covered by this row: the result-page "Inspire match score 0-10" and the wizard accept step (REQ-765 and other rows). Not worked on here.
No code change, so no new fail-first test and no closing grep is needed.

DONE 15a3fea2b
