import pytest

from work_tab_due_first_test import DECIDE, OVERDUE_ROWS, PERSON, SqliteWorkspace, call, hub_shell

pytest.importorskip("sqlglot")

HEADERS = {"x-forwarded-email": PERSON, "x-forwarded-access-token": "tok"}


def keys(tmp_path, **body):
    ws = SqliteWorkspace(tables={"loss_desk_out": OVERDUE_ROWS, "src": []})
    s, _ws, _made = hub_shell(tmp_path, settings=dict(DECIDE, sources=["main.sales.src"]), ws=ws)
    status, out = call(s, "POST", "records", headers=HEADERS, body=dict({"page": "n01_u05", "limit": 25}, **body))
    assert status == 200, out
    return [r["record_key"] for r in out["rows"]]


def test_REQ_058_cut_a_tab_without_due_first_keeps_rank_order(tmp_path):
    assert keys(tmp_path) == ["k1", "k7", "k9"]


def test_REQ_058_cut_the_overdue_tab_still_lists_overdue_first(tmp_path):
    assert keys(tmp_path, due_first=True) == ["k9", "k7", "k1"]


def test_REQ_058_a_list_the_user_sorted_keeps_the_chosen_sort(tmp_path):
    assert keys(tmp_path, sort={"key": "rank", "dir": "asc"}) == ["k1", "k7", "k9"]


def test_REQ_1606_a_list_the_user_sorted_is_not_read_as_a_due_first_list(tmp_path):
    ws = SqliteWorkspace(tables={"loss_desk_out": OVERDUE_ROWS, "src": []})
    s, _ws, _made = hub_shell(tmp_path, settings=dict(DECIDE, sources=["main.sales.src"]), ws=ws)
    status, out = call(s, "POST", "records", headers=HEADERS, body={"page": "n01_u05", "limit": 25, "sort": {"key": "rank", "dir": "asc"}})
    assert status == 200, out
    listed = [sql for sql in (q if isinstance(q, str) else q[0] for q in ws.sql) if "ORDER BY" in sql and "LIMIT 25" in sql]
    assert listed and not [sql for sql in listed if "_inspire_due" in sql], listed
