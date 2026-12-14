C78-DEV-RED-REDACT FIXED root cause: stale test FIXTURE, not a product regression. app/installer/inspire_setup.py still prints "Setup incomplete" on HTTPError (line ~2893, the only error exit). When the `requests` package is absent, app/installer/test/support.py installs a stub whose HTTPError takes no `response=` kwarg and which has no `models.Response`; the test's http_error() then raised AttributeError, which is not caught by the banner's except clause, so no banner. Passes with real requests (CI installs it), fails without it.
Fix (fixture only, for Opus review): support.py stub gains HTTPError(*args, response=None) and models.Response. No assertion, threshold or expected value changed; test_redact.py untouched.
Tests: test_redact.py with requests blocked: before 1 failed 9 passed, after 10 passed; with real requests 10 passed.
Closing grep: only other stub-dependent use is test_setup.py ConnectTimeout (not touched, outside brief).
DONE dad3ed8021
