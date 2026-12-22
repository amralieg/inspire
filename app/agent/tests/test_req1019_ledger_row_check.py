import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import ledger_row_check  # noqa: E402

L = "| REQ-812 | 2026-12-01 | ask | DONE | x |\n| REQ-900 | 2026-12-01 | ask | OPEN | x |\n"


def test_missing_or_open_row_flagged_and_done_row_kept():
    assert ledger_row_check.not_done(L, ["REQ-812"]) == []
    assert ledger_row_check.not_done(L, ["REQ-900", "REQ-1"]) == ["REQ-900: OPEN", "REQ-1: no row"]
