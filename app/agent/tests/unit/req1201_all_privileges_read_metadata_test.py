"""REQ-1201 (high): the ABAC gate needs READ METADATA; ALL PRIVILEGES on the principal does not cover it, so the App is asked for it."""
from v235_abac_read_metadata_test import APP, SOURCE, _rows


def test_req1201_all_privileges_held_does_not_satisfy_the_read_metadata_need(agent_ns):
    plan = agent_ns["implement_access_plan"](SOURCE, _rows(APP, "ALL PRIVILEGES", False), APP, (agent_ns["IMPLEMENT_ABAC_READ_NEED"],))
    assert [g["privilege"] for g in plan["grants"]] == ["READ METADATA"] and plan["gaps"] == [], plan


def test_req1201_read_metadata_held_needs_no_second_grant(agent_ns):
    plan = agent_ns["implement_access_plan"](SOURCE, _rows(APP, "READ METADATA", False), APP, (agent_ns["IMPLEMENT_ABAC_READ_NEED"],))
    assert plan["grants"] == [] and plan["gaps"] == [], plan
