"""REQ-226 (PRESENT): the App audience grant targets the people and groups that open the App, never the workspace group "admins" and
never the App's own service principal, and its copy names who receives the grant.

must-keep: the real implement_app_audience drops admins and the service principal and keeps a group whose name only contains admins.
must-fail: a stub namespace whose implement_app_audience adds the "admins" group back (the REQ-226 defect: the dialog read "admins"
next to the App identity) yields a grantee list with admins, so the check below fails on it."""
from rc2a_user_app_grant_test import ANA, APP_ACL


def _grantees(ns):
    return [p["name"] for p in ns["implement_app_audience"](APP_ACL)]


def _admins_back(ns):
    real = ns["implement_app_audience"]
    return lambda current: real(current) + [{"type": "group", "name": "admins"}]


def test_req226_must_keep_the_real_audience_has_no_admins_and_no_app_identity(agent_ns):
    names = _grantees(agent_ns)
    assert sorted(names) == sorted([ANA, "analysts", "account users"]), names
    assert "admins" not in names and "app-sp" not in names
    why = agent_ns["implement_audience_grant_why"]("analysts")
    assert "analysts" in why and "admins" not in why


def test_req226_must_fail_a_stub_that_adds_admins_back_is_caught(agent_ns):
    stub = dict(agent_ns)
    stub["implement_app_audience"] = _admins_back(agent_ns)
    assert "admins" in _grantees(stub), "the planted stub is the REQ-226 defect"
    assert _grantees(stub) != _grantees(agent_ns), "the check can tell the stub from the real code"
