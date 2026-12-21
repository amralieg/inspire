"""REQ-011: the Use cases dropdown lists the other use cases of the same business (sibling Apps), never this one, and falls back to the deploy list."""
import os
import sys

SERVER = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_core  # noqa: E402
import shell_sql  # noqa: E402

ROWS = [
    {"use_case_id": "N04-U05", "app_name": "this-desk", "app_url": "https://this.example.com/"},
    {"use_case_id": "N05-U02", "app_name": "second-desk", "app_url": "https://second.example.com/"},
    {"use_case_id": "N05-U02", "app_name": "second-desk", "app_url": "https://second.example.com/"},
    {"use_case_id": "N06-U01", "app_name": "plain-desk", "app_url": "http://insecure.example.com/"},
]


class _Shell:
    def __init__(self, settings, rows=None, fail=False):
        self.settings, self.pages, self.rows, self.fail = settings, [{"use_case_id": "N04-U05"}], rows, fail

    def session(self, headers):
        return "ws", "who"

    def run(self, ws, who, sql, params, limit, ttl=0, queued=False):
        if self.fail:
            raise RuntimeError("no read")
        return {"rows": self.rows}


def test_req011_dropdown_lists_other_published_use_cases_once_and_never_this_one():
    got = shell_core.Shell.siblings(_Shell({"siblings_table": "main.inspire.__inspire_implement"}, rows=ROWS), {})
    assert [s["use_case_id"] for s in got] == ["N05-U02"], "this use case, duplicates and insecure URLs are left out"
    assert got[0]["url"] == "https://second.example.com/"


def test_req011_dropdown_keeps_the_deploy_list_when_the_live_read_fails():
    deploy = [{"use_case_id": "N05-U02", "name": "old", "url": "https://old.example.com/"}]
    s = {"siblings": deploy, "siblings_table": "main.inspire.__inspire_implement"}
    assert shell_core.Shell.siblings(_Shell(s, fail=True), {}) == deploy
    assert shell_sql.sibling_items(None, ["N04-U05"]) == []
