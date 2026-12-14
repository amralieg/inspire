merge PASS origin/dev (983264abd) merged into c74_opus800 (5c1aa8c85); only conflicts were generated app/frontend/dist files (rename/rename + index.html), resolved by npm run build; merge commit 448edaae4
notebook-bundle PASS bundle-agent-notebook.mjs leaves no diff; cmp of both notebook copies identical; embed.py write+check current (shell b64 9989e9d07c26); noCompanyNames 9/9 pass
frontend_41 REQ-441 Retry on a failed value row FIXED fails on branch (Retry button never appears), passes after fixture fix, commit 26cb2dba4
frontend_36 Monitor case-plan queueing, no saved value FIXED fails on branch (no case-plan requests; plans [] vs N01-U01,N01-U03), passes after fix, commit 26cb2dba4
root-cause note: 78455bf23 gates useAutoValue on session.mayEdit === true (real backend always sends it); the two tests' mocked session rows omitted it. Fix adds mayEdit:true to the mock rows only, no assertion changed. D-1: Opus review APPROVE. Neighbouring d00ReaderNo403, c49UndoNonOwner, c65wk1_REQ-441a-443 pass 9/9.
not done: no live walk, no CI submit (coordinator runs it); dev-side pass of the two tests not run separately (they have no mayEdit gate on dev)
DONE d43a125fc
