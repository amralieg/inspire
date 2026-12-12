"""The Use cases siblings: one shared filter in shell_sql gives the deploy-time list and the runtime read, and the App falls back to the deploy list."""
import os
import sqlite3
import sys
import types

import pytest

SERVER = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_core  # noqa: E402
import shell_sql  # noqa: E402

ROWS = [
    {"use_case_id": "N05-U02", "app_name": "second-desk", "app_url": "https://second.example.com/"},
    {"use_case_id": "N04-U05", "app_name": "this-desk", "app_url": "https://this.example.com/"},
    {"use_case_id": "N06-U01", "app_name": "third-desk", "app_url": "http://insecure.example.com/"},
    {"use_case_id": "N07-U03", "app_name": "", "app_url": "https://seventh.example.com/"},
    {"use_case_id": "N05-U02", "app_name": "second-desk", "app_url": "https://second.example.com/"},
    "not a row",
]


def test_the_siblings_are_the_other_published_apps_and_never_this_use_case():
    assert shell_sql.sibling_items(ROWS, ["N04-U05"]) == [
        {"use_case_id": "N05-U02", "name": "second-desk", "url": "https://second.example.com/"},
        {"use_case_id": "N07-U03", "name": "Use case (2)", "url": "https://seventh.example.com/"},
    ]
    assert shell_sql.sibling_items(None, ["N04-U05"]) == []


def test_the_siblings_query_reads_the_ready_apps_of_the_implement_table():
    sql = shell_sql.siblings_query("main.inspire.__inspire_implement")
    # F20: it reads the siblings view (done rows only, filtered by the view), not the implement table's status column
    assert "FROM `main`.`inspire`.`__inspire_implement`" in sql and "`app_url` IS NOT NULL" in sql and "`status`" not in sql
    with pytest.raises(ValueError):
        shell_sql.siblings_query("inspire.__inspire_implement")


class _Shell:
    def __init__(self, settings, rows=None, fail=False):
        self.settings = settings
        self.pages = [{"use_case_id": "N04-U05"}]
        self.rows, self.fail, self.ttls = rows, fail, []

    def session(self, headers):
        return "ws", "who"

    def run(self, ws, who, sql, params, limit, ttl=0, queued=False):
        self.ttls.append(ttl)
        if self.fail:
            raise RuntimeError("no read")
        return {"rows": self.rows}


def test_the_runtime_read_wins_when_the_table_is_readable_and_the_deploy_list_is_the_fallback():
    deploy = [{"use_case_id": "N05-U02", "name": "old", "url": "https://old.example.com/"}]
    settings = {"siblings": deploy, "siblings_table": "main.inspire.__inspire_implement"}
    live = _Shell(settings, rows=ROWS)
    assert [s["use_case_id"] for s in shell_core.Shell.siblings(live, {})] == ["N05-U02", "N07-U03"]
    assert shell_core.Shell.siblings(_Shell(settings, fail=True), {}) == deploy
    assert shell_core.Shell.siblings(_Shell({"siblings": deploy}), {}) == deploy
    # REQ-065: a rebuilt sibling shows within a minute, not after the 10-minute options cache
    assert live.ttls and max(live.ttls) <= 60


class _SiblingRow:
    def __init__(self, values):
        self.values = values

    def asDict(self):
        return dict(self.values)


class _SiblingSpark:
    """Records the SQL the agent runs; answers with the implement rows of the other use cases."""

    def __init__(self, rows):
        self.rows, self.sql_text = rows, []

    def sql(self, text, args=None):
        self.sql_text.append(text)
        rows = [_SiblingRow(row) for row in self.rows]

        class _Result:
            def collect(self_inner):
                return rows
        return _Result()


def test_the_agent_reads_the_siblings_from_the_implement_table_through_the_table_helper(agent_ns):
    """REQ-011 / REQ-354: the agent has no implement_table attribute (only the step writer has one), so reading it through the attribute
    returned an empty sibling list on every run and the App's use-case dropdown was always empty. The read goes through _implement_table_sql."""
    cls = agent_ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.inspire_database = "cat.db"
    obj.logger = agent_ns["logging"].getLogger("siblings-test")
    obj.spark = _SiblingSpark([{"use_case_id": "N05-U02", "app_name": "second-desk", "app_url": "https://second.example.com/"},
                               {"use_case_id": "N04-U05", "app_name": "this-desk", "app_url": "https://this.example.com/"}])
    assert not hasattr(obj, "implement_table")
    modules = {"shell_sql": types.SimpleNamespace(sibling_items=lambda rows, ucs: [r for r in rows if r["use_case_id"] not in ucs])}
    items = obj._implement_siblings({"uc_id": "N04-U05"}, modules)
    assert items == [{"use_case_id": "N05-U02", "app_name": "second-desk", "app_url": "https://second.example.com/"}]
    assert len(obj.spark.sql_text) == 1
    assert f"FROM {obj._implement_table_sql()} " in obj.spark.sql_text[0] and "__inspire_implement" in obj._implement_table_sql()
    assert "__inspire_usecases" not in obj.spark.sql_text[0]


# REQ-C47-CUJ-C-F20: the live siblings view lists every done status, so #1 sees #2 and #3
def test_c47_cuj_c_f20_the_view_holds_three_columns_of_every_done_status_and_nothing_else(agent_ns):
    """C47-CUJ-C-F20 (REQ-011, REQ-065): ready_with_warnings counts as done, from the constant itself."""
    done = agent_ns["IMPLEMENT_DONE_STATUSES"]
    assert "ready_with_warnings" in done
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE impl (use_case_id, app_name, app_url, status, session_id)")
    for at, status in enumerate([*done, "failed", "running"]):
        db.execute("INSERT INTO impl VALUES (?, ?, ?, ?, 'secret')", (f"U{at}", f"app{at}", f"https://u{at}.example.com/", status))
    db.execute("INSERT INTO impl VALUES ('Unone', 'x', NULL, 'ready', 'secret')")
    cursor = db.execute(agent_ns["implement_siblings_select"]("impl").replace("AS STRING", "AS TEXT"))
    assert [c[0] for c in cursor.description] == ["use_case_id", "app_name", "app_url"]
    assert sorted(r[0] for r in cursor.fetchall()) == sorted(f"U{at}" for at in range(len(done)))


def test_the_build_creates_the_view_grants_it_to_the_app_and_bakes_it_as_the_live_source(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.inspire_database = "cat.db"
    obj.logger = agent_ns["logging"].getLogger("siblings-test")
    ran = []
    obj._implement_sql_retried = lambda statement: ran.append(statement)
    assert obj._implement_siblings_view() == ["`cat`.`db`.__inspire_implement_siblings"]
    assert ran[0].startswith("CREATE VIEW IF NOT EXISTS `cat`.`db`.__inspire_implement_siblings AS SELECT") and "ready_with_warnings" in ran[0]
    grants = [agent_ns["implement_grant_sql"](n, "sp") for n in agent_ns["implement_scope_grant_needs"](obj._implement_siblings_view()[0], "sp")]
    assert any(g.startswith("GRANT SELECT ON") and "__inspire_implement_siblings" in g for g in grants)
    assert agent_ns["implement_siblings_view"]("cat.db").endswith(".__inspire_implement_siblings")


def test_a_sibling_built_after_the_app_shows_on_the_next_live_read_and_a_refused_read_is_logged(capsys):
    deploy = []
    settings = {"siblings": deploy, "siblings_table": "main.inspire.__inspire_implement_siblings"}
    shell = _Shell(settings, rows=[])
    assert shell_core.Shell.siblings(shell, {}) == []
    shell.rows = [{"use_case_id": "N08-U01", "app_name": "late-desk", "app_url": "https://late.example.com/"}]
    assert [s["use_case_id"] for s in shell_core.Shell.siblings(shell, {})] == ["N08-U01"]
    assert shell.ttls and max(shell.ttls) == shell_sql.SIBLINGS_TTL_S <= 30
    shell_core.Shell.siblings(_Shell(settings, fail=True), {})
    assert "[SIBLINGS] the other use cases could not be read live (no read)" in capsys.readouterr().err


def test_a_shared_app_keeps_the_live_siblings_source_when_a_use_case_joins_it(agent_ns):
    """C47-CUJ-C-F20 (REQ-011, REQ-065): a joined App was first built without the siblings view, so its held settings never got it."""
    held = {"version": 1, "pages": ["a"], "jobs": {}, "siblings": [], "built_at": "t0"}
    host = {"merged": True, "pages": [{"id": "a", "use_case_id": "U1"}], "settings": held, "owner": None}
    ours = {"version": 2, "built_at": "t1", "jobs": {}, "alerts": {}, "siblings": [{"use_case_id": "U9", "name": "n", "url": "https://x/"}],
            "siblings_table": "`cat`.`db`.__inspire_implement_siblings"}
    merged, _pages, _page = agent_ns["implement_app_merge"](host, ours, {"id": "b", "use_case_id": "U2"}, "s2", {})
    assert merged["siblings_table"] == ours["siblings_table"]
    assert merged["siblings"] == ours["siblings"]


def test_a_shared_app_baked_siblings_never_list_a_page_the_app_already_holds(agent_ns):
    """C47-CUJ-C-F20 follow-up (REQ-011, REQ-065): the live read drops every page of the App; the baked fallback must too."""
    held = {"version": 1, "pages": ["a", "b"], "jobs": {}, "siblings": [], "built_at": "t0"}
    host = {"merged": True, "pages": [{"id": "a", "use_case_id": "U1"}, {"id": "b", "use_case_id": "U3"}], "settings": held, "owner": None}
    item = lambda u: {"use_case_id": u, "name": u, "url": "https://x/"}  # noqa: E731
    ours = {"version": 2, "built_at": "t1", "jobs": {}, "alerts": {}, "siblings": [item("U1"), item("U3"), item("U9")]}
    merged, _pages, _page = agent_ns["implement_app_merge"](host, ours, {"id": "c", "use_case_id": "U2"}, "s2", {})
    assert [s["use_case_id"] for s in merged["siblings"]] == ["U9"]


def test_the_audience_of_a_user_authorization_app_is_granted_the_siblings_view_after_the_share(agent_ns):
    """C47-CUJ-C-F20 follow-up (REQ-011): the audience is empty at deploy of a new App, so the after-share grant must carry the siblings view."""
    import logging
    ran = []
    obj = agent_ns["DatabricksInspire"].__new__(agent_ns["DatabricksInspire"])
    obj.spark = types.SimpleNamespace(sql=lambda s: ran.append(s))
    obj.logger = logging.getLogger("siblings-audience")
    obj.inspire_database = "cat.db"
    obj._implement_table_sql = lambda: "`cat`.`db`.__inspire_implement"
    obj._implement_api = lambda m, p, body=None: {"access_control_list": [
        {"user_name": "person@example.com", "all_permissions": [{"permission_level": "CAN_USE"}]}]}
    context = {"reasons_view": "", "permissions": [], "published_views": {"app": ["`cat`.`db`.some_scope"]}}
    obj._implement_app_audience_after_share(context, "app-x", {})
    assert any(s.startswith("GRANT SELECT ON") and "__inspire_implement_siblings" in s and "person@example.com" in s for s in ran)
