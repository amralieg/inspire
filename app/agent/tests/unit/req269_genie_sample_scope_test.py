"""REQ-269: a Genie answer over a sampled first-run scope says it covers the first-run sample and its record count; a count that read
the scope's own source table is a full-table answer and is never labelled sample-based."""
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(os.path.dirname(TESTS)), "agent", "app_shell", "server")
for path in (SERVER, TESTS):
    if path not in sys.path:
        sys.path.insert(0, path)

import shell_agent  # noqa: E402

SOURCE = "cat_a._inspire.trips"
SCOPE = {"scope": "records", "table": SOURCE, "records": 1000, "key": "trip_id"}


def finish(sql, text="There were 4 trips (sample-based)."):
    return shell_agent.finish_text(text, "How many trips?", genie=[{"sql": sql, "rows": [], "scope": SCOPE}])


def test_a_count_over_a_result_table_of_a_sampled_scope_names_the_first_run_sample_and_its_records():
    out = finish("SELECT COUNT(*) FROM cat_a._inspire.trips_scored WHERE trip_date BETWEEN '2016-02-01' AND '2016-02-07'")
    assert out.endswith("Counted over the first-run sample of 1,000 records."), out
    assert "whole" not in out


def test_a_join_that_reads_a_result_table_is_still_the_sample():
    out = finish("SELECT COUNT(*) FROM cat_a._inspire.trips t JOIN cat_a._inspire.trips_scored s ON t.trip_id = s.trip_id")
    assert out.endswith("Counted over the first-run sample of 1,000 records."), out


def test_a_count_over_the_scopes_own_source_table_is_whole_table_and_never_sample_based():
    out = finish("SELECT COUNT(*) FROM `cat_a`.`_inspire`.`TRIPS` WHERE trip_date BETWEEN '2016-02-01' AND '2016-02-07'")
    assert "sample" not in out.casefold(), out
    assert out.endswith("Counted over the whole trips table."), out
    assert "(sample-based)" not in out


def test_a_count_answered_from_the_page_context_with_no_genie_call_still_names_the_first_run_sample():
    out = shell_agent.finish_text("There are 1,000 trips in the current results.", "How many trips are there in total?", scope=SCOPE)
    assert out.endswith("Counted over the first-run sample of 1,000 records."), out


def test_a_non_count_answer_from_the_page_context_gets_no_scope_line():
    out = shell_agent.finish_text("The page shows the open trips first.", "What does this page show?", scope=SCOPE)
    assert "Counted over" not in out, out


def test_an_all_rows_scope_adds_no_sample_line_without_a_genie_call():
    out = shell_agent.finish_text("There are 9 trips.", "How many trips are there?", scope={"scope": "all", "table": SOURCE})
    assert "Counted over" not in out, out


def test_an_earlier_sampled_call_still_names_the_sample_when_the_last_call_read_the_whole_source():
    sampled = {"sql": "SELECT COUNT(*) FROM cat_a._inspire.trips_scored", "rows": [], "scope": SCOPE}
    whole = {"sql": f"SELECT COUNT(*) FROM {SOURCE}", "rows": [], "scope": SCOPE}
    out = shell_agent.finish_text("There were 4 trips.", "How many trips?", genie=[sampled, whole])
    assert out.endswith("Counted over the first-run sample of 1,000 records."), out
