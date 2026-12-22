from v161_shared_unshare_test import DASH_PERMS, _shared, _sharer
from v161_shared_grants_test import OWNER


def _step(inst):
    return [e for e in inst.emitted if e.get("step_name") == "Sharing"][-1]["message"]


def test_the_sharing_step_says_every_asset_went_to_all_workspace_users(agent_ns):
    inst = _sharer(agent_ns, [OWNER])
    warnings = inst._implement_share("N01-U01", "main.inspire.churn_out", _shared(agent_ns, "kept@example.com"), {"dashboard": "d1"}, None, asset_status={"dashboard": {"state": "ready"}, "grants": {}})
    assert warnings == []
    puts = [c[2]["access_control_list"] for c in inst.calls if c[:2] == ("PATCH", DASH_PERMS)]
    assert {"group_name": "users", "permission_level": "CAN_RUN"} in puts[-1]
    message = _step(inst)
    assert "all workspace users" in message, message
    assert "principal" in message, "the listed people are still counted"


def test_with_no_one_listed_the_step_never_says_shared_with_no_one(agent_ns):
    inst = _sharer(agent_ns, [OWNER])
    inst._implement_builder = lambda: ""
    inst._implement_share("N01-U01", "main.inspire.churn_out", _shared(agent_ns), {"dashboard": "d1"}, None, asset_status={"dashboard": {"state": "ready"}, "grants": {}}, requester="")
    message = _step(inst)
    assert "no one" not in message and "all workspace users" in message, message
