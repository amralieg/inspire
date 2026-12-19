REQ-593b SUPERSEDED-BY REQ-593d (ledger: "Supersedes REQ-593b"); covered by the tests below, all run from app/ with node --test
REQ-593b ON-DEV 1618cf5a1 test app/backend/test/req593aAllowedReasons.test.js PASS 3/3 (discovery routes read as the person)
REQ-593b ON-DEV edc7b51a5 test app/backend/test/req593a_identity.test.js PASS 5/5 (no route uses the App token without a named reason)
REQ-593b ON-DEV deab96ed0 test app/backend/test/c47SourceGrantRows.test.js PASS 4/4 (grant offer asks only for what the App lacks)
REQ-593b ON-DEV dev test app/backend/test/req826RequestAccessCopy.test.js PASS 3/3 (Request Access copy on unreadable tables; needs backend and frontend npm ci)
REQ-593b FIXED test app/backend/test/req593ReadableTables.test.js fail-before 1 of 2 (REQ-1478 'Business Name is required' threw before the assertion), pass-after 2 of 2; fixture input only, no assertion, threshold or expected value changed; Opus reviewer APPROVE, recorded D-nb126-1
Not covered by a test or run in this session: live walk (App installs and my-uae/my-adp banned; node suites hold on serverless). Node suites for this branch to be proven on GitHub CI.
DONE 3f0a32c38
