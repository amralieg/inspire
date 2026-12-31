import importlib.util
import pathlib

import pytest

APP = pathlib.Path(__file__).resolve().parents[3]
_spec = importlib.util.spec_from_file_location("ledger_publish_cells", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)

COLS = ["REQ", "Asked (UTC)", "Ask", "State", "Lane / branch", "Evidence", "Live acceptance check", "Release", "Walk", "Kind", "Severity"]
HEAD = "| " + " | ".join(COLS) + " |\n|" + "---|" * 11 + "\n"
GOOD = "| REQ-1 | 2026-12-23 | ask | OPEN |  | ev | check | RC customer scope |  | issue | High |\n"
TWELVE = "| REQ-2 | 2026-12-23 | ask | OPEN |  | ev | wc -l | check | RC customer scope |  | issue | High |\n"
SIX = "| REQ-3 | Urgent | Important | OPEN |  | State as recorded: (issue, High) text |\n"


def test_twelve_and_six_cell_rows_raise(tmp_path, monkeypatch):
    out = tmp_path / "ledger.md"
    out.write_text(HEAD + GOOD + TWELVE + SIX, encoding="utf-8")
    assert lp.cell_count_failures(out.read_text(encoding="utf-8")) == ["REQ-2: 12 cells, expected 11", "REQ-3: 6 cells, expected 11"]
    monkeypatch.setattr(lp, "OUT", out)
    assert lp.main(["--check", "--out", str(out)]) == 1
    scope = tmp_path / "scope.txt"
    scope.write_text("", encoding="utf-8")
    monkeypatch.setattr(lp, "CUSTOMER", __import__("re").compile("x"))
    with pytest.raises(SystemExit) as err:
        lp.main(["--ledger", str(out), "--scope", str(scope), "--out", str(tmp_path / "pub.md")])
    assert "REQ-2: 12 cells" in str(err.value) and "REQ-3: 6 cells" in str(err.value)


def test_eleven_cell_rows_pass(tmp_path, monkeypatch):
    out = tmp_path / "ledger.md"
    out.write_text(HEAD + GOOD, encoding="utf-8")
    assert lp.cell_count_failures(out.read_text(encoding="utf-8")) == []
    assert lp.main(["--check", "--out", str(out)]) == 0
