import json
import logging
import os

import pytest

ACL = json.load(open(os.path.join(os.path.dirname(__file__), "..", "fixtures", "req226_live_app_acl.json")))


def test_the_acl_of_a_real_app_gives_a_dialog_entry_for_each_opener_never_admins_or_the_app_identity(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.logger = logging.getLogger("req226-live")
    obj._implement_api = lambda method, path, body=None, query=None: ACL
    obj._implement_app_principal_grants = lambda principal, views, reasons, ran=None: [f"GRANT SELECT ON TABLE `c`.`s`.`v` TO `{principal}`"]
    assert any(str(e.get("group_name")).lower() == "admins" for e in ACL["access_control_list"])
    permissions = []
    audience, problems = obj._implement_app_audience_grants("inspire-rc6bd", ["c.s.v"], "", permissions)
    assert problems == [] and audience
    granted = {p["principal"] for p in permissions}
    assert granted == {p["name"] for p in audience}
    assert "admins" not in {g.lower() for g in granted}
    sps = {str(e.get("service_principal_name")) for e in ACL["access_control_list"] if e.get("service_principal_name")}
    assert sps and not granted & sps
    for entry in permissions:
        assert entry["why"] == agent_ns["implement_audience_grant_why"](entry["principal"])
        assert entry["why"].startswith(f"These commands give {entry['principal']} read access")
