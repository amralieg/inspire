import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import governor_checks as g  # noqa: E402


def test_done_report_closes_only_rows_it_passed():
    assert g.report_closes("walk1 DONE (REQ-616 About tooltip PASS)") == ["REQ-616"]
    assert g.report_closes("walk1 DONE (REQ-616 About tooltip FAIL)") == []
    assert g.report_closes("walk1 WAITING (REQ-616 PASS)") == []
