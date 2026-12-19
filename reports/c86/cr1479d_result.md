REQ-1479 FIXED d5a37b4224dc286fa2957c2f3381559cad8a4e49 test app/scripts/live_walk/test/test_owned_cleanup.py sweep 0 failing with 'maximum limit of' apps / 1962 runs read (my-gcp 1000 read, capped by the 1000-run read limit so it may not cover the full 3 h; my-aws 962) 3 h
Fail-first: 5 errors before the fix, 11 OK after (python3 -m unittest test_owned_cleanup, run from app/scripts/live_walk/test). noCompanyNames 11/11 pass, notebook cmp clean. GitHub CI for the branch not yet cited.
Failed runs checked for the error text: my-gcp 207, my-aws 246. No App created or deleted for the proof.
Apps/jobs/dashboards created by this session: none.
DONE d5a37b4224dc286fa2957c2f3381559cad8a4e49
