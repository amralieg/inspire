REQ-253 on dev: the fix (shell_redact.py carries the INSPIRE_CONTRACT_EXAMPLES clause, shell and notebook redaction byte for byte) is already on origin/dev 86ad7a2fa as 3ae620bf8 (REQ-277); c19d0fe56 (q253) was never merged but is superseded; mrg253 merge 94fd0aaf3 has a shell_redact.py identical to dev's (empty diff). Nothing missing.
REQ-253 PASS test-suite row, no UI: on origin/dev 86ad7a2fa tests/unit/v169_one_redaction_test.py (incl. byte_for_byte) ran 56 passed, 0 failed; noCompanyNames 11/11 pass; notebook cmp ok; bundle script leaves no diff.
REQ-253 1440x900 NOT-WALKABLE no UI surface; the passing test above is the proof. No screenshot exists.
REQ-253 1280x800 NOT-WALKABLE same reason. No App, job or asset created (D-33 n/a). Not run: the other v142/v161/v168 files (coordinator's serverless full CI).
DONE 901e3c62b
