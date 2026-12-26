import copy
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
for path in (os.path.join(HERE, "unit"), os.path.join(os.path.dirname(HERE), "agent", "app_shell", "server")):
    if path not in sys.path:
        sys.path.insert(0, path)

import shell_core  # noqa: E402
from v141_app_shell_test import PAGE, SETTINGS, FakeWorkspace, app_dir, call  # noqa: E402


def test_REQ1228_get_app_lists_the_page_when_its_saved_money_rule_cannot_be_read(tmp_path):
    sp = FakeWorkspace()
    settings = dict(copy.deepcopy(SETTINGS), sources=["main.pricing.loss_desk_out"], host="inspire")
    s = shell_core.Shell(app_dir(tmp_path, settings), env={"DATABRICKS_WAREHOUSE_ID": "wh1"}, sp_factory=lambda: sp, user_factory=lambda h, t: FakeWorkspace())
    s.pages = [dict(PAGE, datasets=[dict(d, sql="SELECT * FROM main.pricing.loss_desk_out") for d in PAGE["datasets"]])]

    def broken(page):
        raise RuntimeError("warehouse refused the money rule read")

    s.with_saved_money = broken
    status, out = call(s, "GET", "app", None, {"x-forwarded-access-token": "tok", "x-forwarded-email": "ana@example.com"}, None)
    assert status == 200, f"REQ-1228: GET /api/app answered {status}: {str(out)[:300]}"
    assert [p["id"] for p in out["pages"]] == [PAGE["id"]]
