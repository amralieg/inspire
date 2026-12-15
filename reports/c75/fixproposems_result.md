C67-START-SYNC-ROUTES domains/propose (3000 ms bar, unchanged)
ROOT CAUSE: the only awaited call in the handler is the model serving call (askJson -> chatModel, up to 2 attempts, per 300-table chunk); no warehouse SQL or catalog listing runs in this route. It took 3272/3176 ms in the walk, over the bar.
FIX: the route runs on the existing launch board (LB.answered, waitMs 1500): a model answer inside 1.5 s is a plain 200; a slower one answers 202 {state:'starting', launch_id} at about 1.5 s and GET /api/run/launch/:id returns the same body or the same error. The frontend already follows 202 in makeApiPostJson (followLaunch), so no UI change: progress and the proposed domains show as before; user-named domains pass through propose() untouched.
BEFORE: 3272 ms desktop, 3176 ms laptop (walkdevhi5). AFTER (stubbed 5 s model, local): 202 in under 3000 ms (about 1.5 s); the same stub on the base code answers after 5.6 s (test fails).
TESTS: backend/test/scopeDomains.test.js (+2: 5 s model gets a 202 under 3000 ms and the follow route holds the unchanged proposal; quick model 200 and the 400 'tables are required.' error unchanged). Ran scopeDomains, launchLedger, routeIdentity, noCompanyNames: pass; notebook cmp ok, bundle no diff.
NOT DONE: no live walk or serverless CI (coordinator reruns routetiming at 3000 ms); launch and run/check not touched; no UI test added (contract handled by the existing 202 follower); the page waits up to one 2 s poll after a 202 before reading the proposal.
R01 PASS(local, unwalked) C67-START-SYNC-ROUTES propose 202 under 3000 ms
DONE 4d36c799d
