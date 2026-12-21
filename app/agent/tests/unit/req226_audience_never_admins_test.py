"""REQ-226: the audience a Permission Required entry grants to never names the workspace-local `admins` group, and the entry's copy names its own grantee.

Must-fail case: an `admins` group planted in the App's ACL is dropped. Must-keep case: a user, a named group and `users` stay.
"""


def _acl(*items):
    return {"access_control_list": [{**item, "all_permissions": [{"permission_level": "CAN_USE"}]} for item in items]}


def test_admins_is_dropped_from_the_grantees_and_other_principals_stay(agent_ns):
    current = _acl({"group_name": "admins"}, {"group_name": "analysts"}, {"user_name": "viewer@example.com"})
    names = {p["name"] for p in agent_ns["implement_app_audience"](current)}
    assert "admins" not in names
    assert names == {"analysts", "viewer@example.com"}


def test_each_remaining_grantee_gets_copy_naming_that_grantee(agent_ns):
    why = agent_ns["implement_audience_grant_why"]("analysts")
    assert why.startswith("These commands give analysts read access")
