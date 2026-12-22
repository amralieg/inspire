import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import relay_row_gate as g  # noqa: E402

BAD = '| REQ-1359 | 2026-12-16 | walk partial report: continue R04 | BUILDING |  | State as recorded | In Progress | x |  | issue | Medium |'
GOOD = '| REQ-1359 | 2026-12-16 | walk partial report: continue R04 | BUILDING |  | State as recorded | walk9 dispatched 00:03Z | x |  | issue | Medium |'


def test_row_1359_is_flagged_and_a_correct_row_is_kept(tmp_path):
    assert g.violations(BAD) == [("REQ-1359", g.RULES["REQ-1359"].__doc__)]
    assert g.violations(GOOD) == []
    ledger = tmp_path / "l.md"
    ledger.write_text(BAD + "\n")
    assert g.main([str(ledger)]) == 1
    ledger.write_text(GOOD + "\n")
    assert g.main([str(ledger)]) == 0
