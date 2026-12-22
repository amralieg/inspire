import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import ledger_conduct_check as c


def test_req1175_flags_eight_of_fourteen_and_keeps_fourteen():
    assert c.live_sessions(8) == ["live sessions 8 below the required 14"]
    assert c.live_sessions(14) == []
