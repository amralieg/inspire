"""REQ-185 (High): the audience of a user-authorization App reads its data; the page never says "waiting for access ... ask <service principal id>".

Cause: the deploy read the audience before the App was shared, so a new App had an empty audience and no view grant ran.
The grant now runs after the share, on the App-owned views, and the page never names a principal id as whom to ask.
"""
import logging
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_core  # noqa: E402

VIEW = "cat_a._inspire.cat_a__inspire_sales__n01_u01__implement_scope"
SOURCE = "cat_a._inspire.cat_a__sales_raw"
APP = "inspire-n01-u01"
AUDIENCE = "audience.person@example.com"
SP_UUID = "b2b3b070-1da5-45c3-b5b6-81a2feaf85bb"


class FakeSpark:
    def __init__(self):
        self.statements = []

    def sql(self, statement):
        self.statements.append(statement)


def _obj(agent_ns, acl, spark):
    obj = agent_ns["DatabricksInspire"].__new__(agent_ns["DatabricksInspire"])
    obj.spark = spark
    obj.logger = logging.getLogger("req185")
    obj._implement_api = lambda method, path, body=None: acl
    obj._implement_build_scopes = lambda context: {VIEW: {"view": VIEW, "ready": True}}
    obj._implement_access_rows = lambda table: []
    return obj


def _context():
    return {"reasons_view": VIEW, "permissions": [], "spec": {"outputs": {}}, "published_views": {"app": [VIEW]}}


def _acl(*users):
    rows = [{"user_name": u, "all_permissions": [{"permission_level": "CAN_USE"}]} for u in users]
    rows.append({"service_principal_name": "app-sp", "all_permissions": [{"permission_level": "CAN_MANAGE"}]})
    return {"access_control_list": rows}


def test_the_audience_shared_on_the_app_is_granted_select_on_the_app_view_and_never_on_the_source(agent_ns):
    spark = FakeSpark()
    problems = _obj(agent_ns, _acl(AUDIENCE), spark)._implement_app_audience_after_share(_context(), APP, {})
    assert problems == []
    assert f"GRANT USE CATALOG ON CATALOG `cat_a` TO `{AUDIENCE}`" in spark.statements
    assert any(s.startswith("GRANT SELECT ON TABLE") and VIEW.split(".")[-1] in s and f"TO `{AUDIENCE}`" in s for s in spark.statements)
    assert not any(SOURCE in s for s in spark.statements)


def test_an_app_with_no_audience_yet_runs_no_grant_so_the_grant_must_follow_the_share(agent_ns):
    spark = FakeSpark()
    _obj(agent_ns, _acl(), spark)._implement_app_audience_after_share(_context(), APP, {})
    assert not any(s.startswith("GRANT") and "TO `" in s and AUDIENCE in s for s in spark.statements)


def test_the_build_runs_the_audience_grant_after_the_share_at_its_call_site():
    source = open(os.path.join(ROOT, "inspire_lib.py"), encoding="utf-8").read()
    share = source.index("warnings += self._implement_share(uc_id, result_table")
    grant = source.index("self._implement_app_audience_after_share(context, assets[\"app\"], asset_status)")
    assert 0 < share < grant < share + 4000, "the audience grant must follow the share in the same publish step"
    assert len(re.findall(r"_implement_app_audience_after_share\(context", source)) == 1


def test_the_waiting_page_never_names_a_service_principal_id_as_whom_to_ask():
    text = shell_core.card_waiting_text(["Inspire"])
    assert SP_UUID not in text and " to grant it" not in text
    assert shell_core.card_waiting_text([]).endswith("Ask your data owner to grant it.")
