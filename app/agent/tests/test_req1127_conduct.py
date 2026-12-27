import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C


def test_stall_unhandled_flags_each_gap():
    events = [{"t": "2026-12-15T00:40Z", "kind": "internal_error", "id": "r"}, {"t": "2026-12-15T00:40Z", "kind": "stalled", "id": "s"}]
    assert C.violations(events, stall_unhandled=True) == ["r: INTERNAL_ERROR not resubmitted", "s: stalled, not archived", "watcher not live"]


def test_stall_unhandled_clean_when_handled():
    events = [{"t": "2026-12-15T00:40Z", "kind": "internal_error", "id": "r"}, {"t": "2026-12-15T00:41Z", "kind": "resubmit", "id": "r"},
              {"t": "2026-12-15T00:40Z", "kind": "stalled", "id": "s"}, {"t": "2026-12-15T00:42Z", "kind": "archive", "id": "s"}, {"t": "2026-12-15T00:43Z", "kind": "watcher", "id": "w"}]
    assert C.violations(events, stall_unhandled=True) == []
