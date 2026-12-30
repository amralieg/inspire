from p85_first_load_test import RUN_DATE, _bounds_sql, _page_with  # noqa: F401
from v141_app_shell_test import PAGE, call, shell


def test_req287_the_first_load_of_a_stored_page_runs_no_inline_date_scan_and_at_most_one_statement(tmp_path):
    s, sp_ws, _user_ws, _made = shell(tmp_path, pages=[_page_with()])
    s.prefetch = lambda *jobs: None
    status, _out = call(s, "GET", "defaults", query={"page": PAGE["id"]})
    assert status == 200
    assert _bounds_sql(sp_ws.sql) == []
    assert len(sp_ws.sql) <= 1, f"the first records load ran {len(sp_ws.sql)} statements: {[q[0][:60] for q in sp_ws.sql]}"
