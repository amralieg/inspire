import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(HERE), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_core  # noqa: E402


def test_req058_overdue_items_listed_due_first_whatever_the_row_order():
    rows = [{"kind": "overdue", "k": k, "label": k, "at": at, "n": 3}
            for k, at in (("c", "2026-03-09 00:00:00"), ("a", "2026-01-02 00:00:00"), ("b", "2026-02-01 00:00:00"))]
    items = shell_core.my_work_view(rows)["overdue"]["items"]
    assert [i["key"] for i in items] == ["a", "b", "c"]
