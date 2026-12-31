import logging
import os
import sys

import pytest

pytestmark = pytest.mark.skipif(not os.path.isdir("/local_disk0"), reason="live check: runs on Databricks serverless")


def _real_client():
    stubbed = {k: sys.modules.pop(k) for k in list(sys.modules) if k == "databricks" or k.startswith("databricks.")}
    try:
        from databricks.sdk import WorkspaceClient
        return WorkspaceClient()
    finally:
        for k in [k for k in sys.modules if k == "databricks" or k.startswith("databricks.")]:
            if k not in stubbed:
                pass
        sys.modules.update(stubbed)


def _live_app_with_admins(client):
    for app in client.apps.list():
        acl = client.api_client.do("GET", f"/api/2.0/permissions/apps/{app.name}") or {}
        if any(str(e.get("group_name") or "").lower() == "admins" for e in acl.get("access_control_list") or []):
            return app.name, acl
    pytest.fail("no App with an admins entry in its live ACL on this workspace")


def test_a_live_app_acl_gives_a_dialog_entry_for_each_opener_never_admins_or_the_app_identity(agent_ns):
    client = _real_client()
    name, acl = _live_app_with_admins(client)
    cls = agent_ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.w_client, obj.logger = client, logging.getLogger("req226-live")
    seen = []
    obj._implement_app_principal_grants = lambda principal, views, reasons, ran=None: seen.append(principal) or [f"GRANT SELECT ON TABLE `c`.`s`.`v` TO `{principal}`"]
    permissions = []
    audience, problems = obj._implement_app_audience_grants(name, ["c.s.v"], "", permissions)
    assert problems == [] and audience
    granted = {p["principal"] for p in permissions}
    assert granted == {p["name"] for p in audience} == set(seen)
    assert "admins" not in {g.lower() for g in granted}
    sps = {str(e.get("service_principal_name")) for e in acl["access_control_list"] if e.get("service_principal_name")}
    assert not granted & sps
    for entry in permissions:
        assert entry["why"] == agent_ns["implement_audience_grant_why"](entry["principal"])
        assert entry["why"].startswith(f"These commands give {entry['principal']} read access")
