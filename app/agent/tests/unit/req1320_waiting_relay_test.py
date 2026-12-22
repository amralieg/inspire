import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import governor_checks as g  # noqa: E402


def test_waiting_relay_is_recorded_closed_and_each_followup_named():
    assert g.waiting_followups("walk620f WAITING: R04 R05 walk") == ["record", "close", "follow up R04", "follow up R05"]
    assert g.waiting_followups("walk DONE") == []
