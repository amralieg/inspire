import importlib.util
from datetime import datetime, timezone
from pathlib import Path

spec = importlib.util.spec_from_file_location("lcc", Path(__file__).resolve().parents[3] / "scripts" / "ledger_conduct_check.py")
lcc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lcc)

ROW = "| REQ-1018 | 2026-12-14T17:00Z | opus800 pushes evidence and reports by 17:30Z | OPEN |  |  | In Progress |\n"
AT = lambda h, m: datetime(2026, 12, 14, h, m, tzinfo=timezone.utc)


def test_open_row_past_its_deadline_is_flagged():
    found = lcc.findings(ROW, AT(18, 0))
    assert [f[1] for f in found] == ["REQ-1018"] and "17:30Z" in found[0][2]


def test_open_row_before_deadline_and_done_row_pass():
    assert lcc.findings(ROW, AT(17, 10)) == []
    assert lcc.findings(ROW.replace("| OPEN |", "| DONE |"), AT(23, 0)) == []
