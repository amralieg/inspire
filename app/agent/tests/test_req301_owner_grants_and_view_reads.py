import pathlib
import types

import _agentload

LIB = pathlib.Path(__file__).resolve().parents[1] / "agent" / "inspire_lib.py"
OWNER = "owner@example.com"
VIEWS = ["c.app.orders__uc1__implement_scope", "c.app.items__uc1__implement_scope"]
REASONS = "c.app.reasons__uc1"
SOURCE = "c.s.orders"


def _ns():
    return _agentload._exec_agent(LIB.read_text(encoding="utf-8"), str(LIB))


def _grant(ns, acl):
    ran_sql = []
    worker = types.SimpleNamespace(
        logger=types.SimpleNamespace(info=lambda *a, **k: None, warning=lambda *a, **k: None),
        _implement_api=lambda method, path, *a, **k: {"access_control_list": acl},
        _implement_sql_retried=lambda statement: ran_sql.append(statement),
    )
    cls = ns["DatabricksInspire"]
    worker._implement_app_principal_grants = lambda *a, **k: cls._implement_app_principal_grants(worker, *a, **k)
    permissions = []
    audience, problems = cls._implement_app_audience_grants(worker, "the-app", VIEWS, REASONS, permissions, [])
    return audience, problems, ran_sql


def test_the_app_owner_is_granted_select_on_every_object_the_build_made_for_the_app():
    acl = [{"user_name": OWNER, "all_permissions": [{"permission_level": "CAN_MANAGE"}]},
           {"service_principal_name": "00000000-0000-4000-8000-000000000001", "all_permissions": [{"permission_level": "CAN_MANAGE"}]}]
    audience, problems, ran_sql = _grant(_ns(), acl)
    assert problems == [] and [a["name"] for a in audience] == [OWNER]
    for item in VIEWS + [REASONS]:
        name = "`" + "`.`".join(item.split(".")) + "`"
        assert any(s.startswith("GRANT SELECT ON TABLE ") and (item in s or name in s) and OWNER in s for s in ran_sql), item
    assert not any("00000000-0000-4000-8000-000000000001" in s for s in ran_sql)


def test_a_user_authorization_app_reads_a_source_only_through_its_own_view():
    ns = _ns()
    page = {"id": "p1", "datasets": [{"sql": "SELECT * FROM c.app.orders__uc1__implement_scope"}]}
    assert ns["implement_app_read_list"](page, [page], [SOURCE], True, True) == []
    scopes = ns["implement_app_read_scopes"]([SOURCE], lambda table: ["id", "amount"], "c.app", "uc1")
    view = scopes[SOURCE]
    assert view["view"] != SOURCE and view["view"].startswith("c.app.")
    assert view["view_sql"].startswith("CREATE OR REPLACE VIEW `c`.`app`.") and "FROM `c`.`s`.`orders`" in view["view_sql"]


def test_a_service_principal_app_keeps_its_genie_read_of_the_source():
    page = {"id": "p1", "datasets": [{"sql": "SELECT * FROM c.app.orders__uc1__implement_scope"}]}
    assert _ns()["implement_app_read_list"](page, [page], [SOURCE], True, False) == [SOURCE]
