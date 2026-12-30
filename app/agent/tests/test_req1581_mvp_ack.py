import copy
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(HERE), "agent", "app_shell", "server")
for path in (os.path.join(HERE, "unit"), SERVER):
    if path not in sys.path:
        sys.path.insert(0, path)

import shell_core  # noqa: E402
from v141_app_shell_test import PAGE, SETTINGS, FakeWorkspace, app_dir, call  # noqa: E402

TOKEN = "x-forwarded-access-token"
ENV = {"DATABRICKS_WAREHOUSE_ID": "wh1", "DATABRICKS_HOST": "dbc-1.example.com", "DATABRICKS_CLIENT_ID": "sp-1"}


def make(tmp_path, name="a"):
    (tmp_path / name).mkdir(exist_ok=True)
    env = dict(ENV, INSPIRE_MVP_ACK_FILE=str(tmp_path / "ack.json"))
    return shell_core.Shell(app_dir(tmp_path / name, dict(copy.deepcopy(SETTINGS), sources=["main.pricing.loss_desk_out"])), env=env,
                            sp_factory=lambda: FakeWorkspace(), user_factory=lambda host, token: FakeWorkspace())


def test_new_user_sees_the_notice_and_a_repeat_user_does_not(tmp_path):
    shell = make(tmp_path)
    ana, ben = {"x-forwarded-email": "Ana@example.com", TOKEN: "t"}, {"x-forwarded-email": "ben@example.com", TOKEN: "t"}
    assert call(shell, "GET", "app", headers=ana)[1]["mvp_acknowledged"] is False
    assert call(shell, "POST", "mvp/ack", headers=ana, body={"acknowledged": True}) == (200, {"acknowledged": True})
    assert call(shell, "GET", "app", headers={"x-forwarded-email": "ana@example.com", TOKEN: "t"})[1]["mvp_acknowledged"] is True
    assert call(shell, "GET", "app", headers=ben)[1]["mvp_acknowledged"] is False
    assert call(make(tmp_path, "b"), "GET", "mvp/ack", headers=ana)[1] == {"acknowledged": True}


def test_forwarded_user_header_identifies_and_no_identity_is_never_acknowledged(tmp_path):
    shell = make(tmp_path)
    assert call(shell, "POST", "mvp/ack", headers={"x-forwarded-user": "u-7"}, body={"acknowledged": True})[1]["acknowledged"] is True
    assert call(shell, "GET", "mvp/ack", headers={"x-forwarded-user": "u-7"})[1]["acknowledged"] is True
    assert call(shell, "POST", "mvp/ack", headers={}, body={"acknowledged": True})[1]["acknowledged"] is False
    assert call(shell, "GET", "mvp/ack", headers={})[1]["acknowledged"] is False


class StoreWorkspace(FakeWorkspace):
    rows = {}
    ddl = []

    def run_sql(self, warehouse, sql, params, limit=5000):
        if "_mvp_acks" not in sql:
            return super().run_sql(warehouse, sql, params, limit)
        if sql.startswith("CREATE TABLE"):
            StoreWorkspace.ddl.append(sql)
            StoreWorkspace.rows.setdefault("t", {})
            return {"columns": [], "rows": [], "truncated": False}
        if "t" not in StoreWorkspace.rows:
            raise shell_core.QueryError("[TABLE_OR_VIEW_NOT_FOUND] the table cannot be found")
        if sql.startswith("INSERT"):
            StoreWorkspace.rows["t"].setdefault(params[0]["value"] if isinstance(params[0], dict) else params[0], 1)
            return {"columns": [], "rows": [], "truncated": False}
        if not params:
            return {"columns": [], "rows": [{"person": who} for who in StoreWorkspace.rows["t"]], "truncated": False}
        who = params[0]["value"] if isinstance(params[0], dict) else params[0]
        return {"columns": [], "rows": [{"person": who}] if who in StoreWorkspace.rows["t"] else [], "truncated": False}


def make_store(tmp_path, name):
    (tmp_path / name).mkdir(exist_ok=True)
    env = dict(ENV, INSPIRE_MVP_ACK_FILE=str(tmp_path / name / "lost-on-restart.json"))
    return shell_core.Shell(app_dir(tmp_path / name, dict(copy.deepcopy(SETTINGS), sources=["main.pricing.loss_desk_out"]),
                            pages=[dict(PAGE, result_table="main.pricing.loss_desk_out")]), env=env,
                            sp_factory=lambda: StoreWorkspace(), user_factory=lambda host, token: StoreWorkspace())


def test_ack_survives_a_restart_through_the_app_store_not_the_local_file(tmp_path):
    StoreWorkspace.rows, StoreWorkspace.ddl = {}, []
    ana = {"x-forwarded-email": "ana@example.com", TOKEN: "t"}
    first = make_store(tmp_path, "one")
    assert call(first, "GET", "mvp/ack", headers=ana)[1] == {"acknowledged": False}
    assert call(first, "POST", "mvp/ack", headers=ana, body={"acknowledged": True})[1] == {"acknowledged": True}
    assert not os.path.exists(first.mvp_acks.path)
    restarted = make_store(tmp_path, "two")
    assert call(restarted, "GET", "app", headers=ana)[1]["mvp_acknowledged"] is True
    assert call(restarted, "GET", "mvp/ack", headers={"x-forwarded-email": "ben@example.com", TOKEN: "t"})[1] == {"acknowledged": False}
    assert len(StoreWorkspace.ddl) == 1


class BrokenWorkspace(FakeWorkspace):
    def run_sql(self, warehouse, sql, params, limit=5000):
        if "_mvp_acks" in sql:
            raise ValueError("unknown url type: '/api/2.0/sql/statements'")
        return super().run_sql(warehouse, sql, params, limit)


def test_req1588_an_unreachable_workspace_never_breaks_the_page_and_the_ack_stays_in_memory(tmp_path):
    (tmp_path / "n").mkdir()
    env = dict(ENV, INSPIRE_MVP_ACK_FILE=str(tmp_path / "ack.json"))
    shell = shell_core.Shell(app_dir(tmp_path / "n", dict(copy.deepcopy(SETTINGS), sources=["main.pricing.loss_desk_out"]),
                                     pages=[dict(PAGE, result_table="main.pricing.loss_desk_out")]), env=env,
                             sp_factory=lambda: BrokenWorkspace(), user_factory=lambda host, token: BrokenWorkspace())
    ana = {"x-forwarded-email": "ana@example.com", TOKEN: "t"}
    assert call(shell, "GET", "app", headers=ana)[1]["mvp_acknowledged"] is False
    assert call(shell, "POST", "mvp/ack", headers=ana, body={"acknowledged": True}) == (200, {"acknowledged": True})
    assert call(shell, "GET", "app", headers=ana)[1]["mvp_acknowledged"] is True


def test_req1588_unset_host_and_warehouse_never_make_mvp_has_or_mvp_store_raise(tmp_path):
    (tmp_path / "n").mkdir()
    env = {"INSPIRE_MVP_ACK_FILE": str(tmp_path / "ack.json")}
    shell = shell_core.Shell(app_dir(tmp_path / "n", dict(copy.deepcopy(SETTINGS), sources=["main.pricing.loss_desk_out"]),
                                     pages=[dict(PAGE, result_table="main.pricing.loss_desk_out")]), env=env,
                             sp_factory=lambda: FakeWorkspace(), user_factory=lambda host, token: FakeWorkspace())
    ana = {"x-forwarded-email": "ana@example.com", TOKEN: "t"}
    assert shell.mvp_store(ana) is None
    assert shell.mvp_has(ana) is False
    assert call(shell, "POST", "mvp/ack", headers=ana, body={"acknowledged": True}) == (200, {"acknowledged": True})
    assert shell.mvp_has(ana) is True


def test_req1602_outside_the_app_identity_the_ack_never_touches_the_workspace_store(tmp_path):
    StoreWorkspace.rows, StoreWorkspace.ddl = {}, []
    (tmp_path / "dev").mkdir()
    env = {"DATABRICKS_WAREHOUSE_ID": "wh1", "DATABRICKS_HOST": "dbc-1.example.com", "INSPIRE_MVP_ACK_FILE": str(tmp_path / "ack.json")}
    shell = shell_core.Shell(app_dir(tmp_path / "dev", dict(copy.deepcopy(SETTINGS), sources=["main.pricing.loss_desk_out"]),
                                     pages=[dict(PAGE, result_table="main.pricing.loss_desk_out")]), env=env,
                             sp_factory=lambda: StoreWorkspace(), user_factory=lambda host, token: StoreWorkspace())
    ana = {"x-forwarded-email": "ana@example.com", TOKEN: "t"}
    assert shell.mvp_store(ana) is None
    assert call(shell, "POST", "mvp/ack", headers=ana, body={"acknowledged": True}) == (200, {"acknowledged": True})
    assert call(shell, "GET", "mvp/ack", headers=ana)[1] == {"acknowledged": True}
    assert StoreWorkspace.ddl == [] and StoreWorkspace.rows == {}
