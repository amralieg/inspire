import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import relay_row_gate as g  # noqa: E402

BAD = '| REQ-1073 | 2026-12-14 | Governor: beat 69 min stale, append it now | DONE |  | State as recorded | Done | x |  | issue | Very Low |'
GOOD = '| REQ-1073 | 2026-12-14 | Governor: beat 69 min stale, append it now | DONE |  | State as recorded | Done fe0c6b0ab | x |  | issue | Very Low |'


def test_row_1073_closed_without_a_commit_is_flagged(tmp_path):
    assert g.violations(BAD) == [("REQ-1073", g.RULES["REQ-1073"].__doc__)]
    assert g.violations(GOOD) == []
    ledger = tmp_path / "l.md"
    ledger.write_text(BAD + "\n")
    assert g.main([str(ledger)]) == 1
    ledger.write_text(GOOD + "\n")
    assert g.main([str(ledger)]) == 0
