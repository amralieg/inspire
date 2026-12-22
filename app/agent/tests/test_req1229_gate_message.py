import copy
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
for path in (os.path.join(HERE, "unit"), os.path.join(os.path.dirname(HERE), "agent", "app_shell", "server")):
    if path not in sys.path:
        sys.path.insert(0, path)

import shell_core  # noqa: E402
from v141_app_shell_test import PAGE, SETTINGS, FakeWorkspace, app_dir, call  # noqa: E402

HEADERS = {"x-forwarded-access-token": "tok", "x-forwarded-email": "ana@example.com"}


def shell(tmp_path, sources):
    sp = FakeWorkspace()
    settings = dict(copy.deepcopy(SETTINGS), sources=list(sources), host="inspire")
    return shell_core.Shell(app_dir(tmp_path, settings), env={"DATABRICKS_WAREHOUSE_ID": "wh1"}, sp_factory=lambda: sp, user_factory=lambda h, t: FakeWorkspace())


def test_REQ1229_a_refusal_for_a_listed_source_no_page_reads_does_not_say_the_tables_are_unlisted(tmp_path):
    s = shell(tmp_path, ["main.s.customers"])
    s.pages = [dict(PAGE, datasets=[], result_table="main.s.out")]
    status, out = call(s, "GET", "app", None, HEADERS, None)
    assert status == 403
    assert "does not list the tables" not in str(out), str(out)[:300]
    assert "No page of this App reads the tables it lists" in str(out), str(out)[:300]


def test_REQ1229_an_app_listing_nothing_still_says_it_lists_no_tables(tmp_path):
    s = shell(tmp_path, [])
    status, out = call(s, "GET", "app", None, HEADERS, None)
    assert status == 403 and "does not list the tables it reads" in str(out), str(out)[:300]
