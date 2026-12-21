"""REQ-1200 (High): the Build MVP wizard's source step stopped at the ABAC policy read gate although the principal held ALL PRIVILEGES.

Root cause (same as REQ-1116 / REQ-1201): ALL PRIVILEGES does not cover READ METADATA, which the ABAC policy read needs, so the
access plan must ask the App for READ METADATA, and must not ask twice once it is held. Row-named proof of that plan on the real
implement_access_plan, plus the denial / grant tests of v235_abac_read_metadata_test.py.
"""
from req1201_all_privileges_read_metadata_test import *  # noqa: F401,F403
from v235_abac_read_metadata_test import *  # noqa: F401,F403
from v240_abac_denial_rule_test import *  # noqa: F401,F403
from v235_abac_read_metadata_test import APP, SOURCE, _rows


def test_req1200_a_principal_with_all_privileges_is_asked_for_read_metadata_so_the_wizard_passes_the_gate(agent_ns):
    plan = agent_ns["implement_access_plan"](SOURCE, _rows(APP, "ALL PRIVILEGES", False), APP, (agent_ns["IMPLEMENT_ABAC_READ_NEED"],))
    assert [g["privilege"] for g in plan["grants"]] == ["READ METADATA"], plan
    assert plan["gaps"] == [], plan
