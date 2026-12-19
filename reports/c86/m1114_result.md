REQ-1114 PASS scratch/c98_m1114 80ffe7d91 origin/dev already satisfies the row: requests stub with full exception tree and verbs landed in d32a95018, 703370443, 8957280fa (REQ-1454, REQ-1458); python3 -m unittest discover -s app/installer/test -p test_setup.py on origin/dev: Ran 140 tests, OK (row recorded 134 + 1 error). test_starter failure is separate per the row.
REQ-1114 NOT-WALKABLE installer test-stub fix, no UI; the passing test on dev is the proof. No App, job or asset created, nothing to delete (D-33).
DONE 80ffe7d91
