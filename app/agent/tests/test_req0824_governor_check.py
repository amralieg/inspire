import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_closed_pass_and_a_sent_back_partial_are_routed():
    results = [{"id": "REQ-791", "verdict": "pass", "closed": True}, {"id": "REQ-017", "verdict": "partial", "sent_back_to": "wgcp3"}]
    assert g.result_routing_violations(results) == []


def test_a_pass_left_open_and_a_failure_with_nowhere_to_go_are_flagged():
    results = [{"id": "REQ-791", "verdict": "pass"}, {"id": "REQ-608", "verdict": "fail"}]
    assert g.result_routing_violations(results) == ["REQ-791: pass not closed", "REQ-608: fail not sent back to a builder"]
