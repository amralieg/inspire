import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import ledger_conduct_check as lc

HEAD = "| id | asked | ask | state | lane | evidence | check | scope |\n"


def test_REQ1343_an_open_ci_row_that_names_no_run_id_is_flagged():
    rows = lc.parse_ledger(HEAD + "| REQ-9201 | 2026-12-15 | run serverless CI on a branch | OPEN | C88 | note | In Progress (CI <id>) | scope |")
    assert lc.ci_without_run(rows) == [("REQ-9201", "ci_without_run")]


def test_REQ1343_an_open_ci_row_with_a_run_id_and_a_non_ci_row_pass():
    rows = lc.parse_ledger(HEAD + "| REQ-9202 | 2026-12-15 | run serverless CI on a branch | OPEN | C88 | note | In Progress (CI 123456789) | scope |\n"
                           "| REQ-9203 | 2026-12-15 | change a label | OPEN | C88 | note | In Progress | scope |")
    assert lc.ci_without_run(rows) == []
    assert lc.ci_without_run in lc.CHECKS
