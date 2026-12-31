"""REQ-1471 (High): the serverless runner refuses shell, frontend and package-less backend suites before any run exists (no npm on serverless)."""
from test_serverless_ci import (  # noqa: F401  the guard tests live with the runner they test; this file names the row
    test_backend_is_refused_when_its_packages_are_declared_but_not_installed,
    test_req1471_main_exits_2_for_every_suite_serverless_cannot_run_and_submits_the_rest,
    test_shell_and_frontend_are_refused_with_a_clear_message_not_an_npm_crash,
    test_a_refused_suite_is_refused_before_submit,
)
