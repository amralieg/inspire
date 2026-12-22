import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import relay_row_gate as g  # noqa: E402

BAD = '| REQ-1382 | 2026-12-16 | fix walk; cleanup waits on the run | BUILDING |  | State as recorded | In Progress | x |  | issue | Medium |'
GOOD = '| REQ-1382 | 2026-12-16 | fix walk; cleanup waits on the run | BUILDING |  | State as recorded | df2a78990 | x |  | issue | Medium |'


def test_row_1382_is_flagged_and_a_correct_row_is_kept(tmp_path):
    assert g.violations(BAD) == [("REQ-1382", g.RULES["REQ-1382"].__doc__)]
    assert g.violations(GOOD) == []
    ledger = tmp_path / "l.md"
    ledger.write_text(BAD + "\n")
    assert g.main([str(ledger)]) == 1
    ledger.write_text(GOOD + "\n")
    assert g.main([str(ledger)]) == 0
