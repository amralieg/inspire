import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import relay_row_gate as g  # noqa: E402

BAD = '| REQ-1362 | 2026-12-16 | DONE report: submit full CI on serverless | BUILDING |  | State as recorded | CI r1 | x |  | issue | Medium |'
GOOD = '| REQ-1362 | 2026-12-16 | DONE report: submit full CI on serverless | BUILDING |  | State as recorded | CI r1; dev baseline r0 | x |  | issue | Medium |'


def test_row_1362_is_flagged_and_a_correct_row_is_kept(tmp_path):
    assert g.violations(BAD) == [("REQ-1362", g.RULES["REQ-1362"].__doc__)]
    assert g.violations(GOOD) == []
    ledger = tmp_path / "l.md"
    ledger.write_text(BAD + "\n")
    assert g.main([str(ledger)]) == 1
    ledger.write_text(GOOD + "\n")
    assert g.main([str(ledger)]) == 0
