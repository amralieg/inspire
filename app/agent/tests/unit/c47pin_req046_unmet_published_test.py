"""REQ-046 pin: a vibe build with one unmet ask publishes the met part and lists the unmet ask; it does not hold."""
from v163_hold_gate_test import ASK, CHART, _asked, _dashboard, _locked, _run, _verdicts


def test_req046_a_build_with_one_unmet_ask_publishes_and_lists_it(agent_ns):
    inst, previous = _locked(agent_ns)
    deployed = []
    inst._implement_runner = lambda uc: "genie"
    inst._implement_dashboard = _dashboard(inst, deployed)
    _verdicts(inst, [ASK], status="missing", evidence="the chart sorts by name")
    assert _run(inst, _asked(previous)) == "ready_with_warnings"
    assert deployed == [CHART], "the met part is published"
    final = inst.updates[-1]
    assert final["status"] != "vibe_not_met" and "held" not in final["asset_status"]
    assert "published with 1 unmet ask" in final["status_message"] and ASK in final["status_message"]
