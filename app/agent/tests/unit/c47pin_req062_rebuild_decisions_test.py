"""REQ-062 pin: a rebuild never drops the decision list (records dataset, layout and decisions option survive)."""
from rc7_gapsA_rebuild_decisions_test import test_a_look_only_rebuild_redeploys_the_held_decision_list_with_its_records_and_decisions as _rebuild


def test_req062_look_only_rebuild_keeps_the_decision_list(agent_ns, tmp_path, monkeypatch):
    _rebuild(agent_ns, tmp_path, monkeypatch)
