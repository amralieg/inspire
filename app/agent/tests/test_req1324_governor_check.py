import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_received_then_go_passes():
    assert g.go_after_received_violations([{"id": "C87", "received_at": "2026-12-15T20:35Z", "go_at": "2026-12-15T20:35Z"}]) == []


def test_go_with_no_received_received_with_no_go_and_go_before_received_are_flagged():
    items = [{"id": "a", "go_at": "2026-12-15T20:35Z"}, {"id": "b", "received_at": "2026-12-15T20:35Z"}, {"id": "c"},
             {"id": "d", "received_at": "2026-12-15T20:36Z", "go_at": "2026-12-15T20:35Z"}]
    assert g.go_after_received_violations(items) == ["a: GO sent with no RECEIVED", "b: RECEIVED but no GO sent", "c: no RECEIVED", "d: GO sent before RECEIVED"]
