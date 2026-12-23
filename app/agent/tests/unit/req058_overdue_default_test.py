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


@pytest.mark.parametrize("body", [{}, {"mine": True}, {"choice": "new"}])
def test_REQ_058_every_tab_lists_overdue_first_even_when_the_caller_sends_no_due_first(tmp_path, body):
    assert keys(tmp_path, **body) == ["k9", "k7", "k1"]


def test_REQ_058_a_list_the_user_sorted_keeps_the_chosen_sort(tmp_path):
    assert keys(tmp_path, sort={"key": "rank", "dir": "asc"}) == ["k1", "k7", "k9"]
