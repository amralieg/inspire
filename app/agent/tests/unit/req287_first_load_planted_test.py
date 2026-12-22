from v141_app_shell_test import PAGE, call, shell

RUN_DATE = {"run_date": {"low": "2024-01-05", "high": "2026-10-15"}}


def first_load_scans_inline(tmp_path, page):
    s, sp_ws, _user_ws, _made = shell(tmp_path, pages=[page])
    s.prefetch = lambda *jobs: None
    status, _out = call(s, "GET", "defaults", query={"page": PAGE["id"]})
    assert status == 200
    return any("MIN(COALESCE(TRY_CAST(" in sql for sql, _params, _limit in sp_ws.sql)


def test_req287_planted_publish_that_stores_no_range_scans_inline(tmp_path):
    assert first_load_scans_inline(tmp_path, dict(PAGE))


def test_req287_kept_publish_that_stores_the_range_never_scans_inline(tmp_path):
    assert not first_load_scans_inline(tmp_path, dict(PAGE, default_range=RUN_DATE))
