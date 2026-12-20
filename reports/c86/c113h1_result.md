# c113h1: REQ-317 REQ-348 REQ-277
Base origin/dev 3f70df37a. All three rows are Python-suite rows with no UI surface (earlier builders: NOT-WALKED); CI is the proof, no live walk or screenshots apply.
Ancestor check (git merge-base --is-ancestor <sha> origin/dev):
- REQ-317: fix state is dev itself (6e18ce464 ANCESTOR); the failures were a venv without app/agent/requirements.txt. Test-only commits b8391daab, 1a73cf3a0 are NOT ancestors (never merged, no code change needed).
- REQ-348: 71ad1ff43 ANCESTOR, a60933c73 ANCESTOR.
- REQ-277: 3ae620bf8, a6f784242, d69eee3a9 ANCESTOR; 287340fba, 9afd8bcc0 not in the clone (rebased away; behaviour present on dev per cr277 report).
Fail-first: cited from earlier builders (cr317/cr348/cr277 results); no new code.
WAITING PR-23 github-ci on scratch/c98_c113h1: read python unit shards 1-10 and installer suite results, write per-row PASS/FAIL (no UI path, CI is proof), end with DONE <sha>
