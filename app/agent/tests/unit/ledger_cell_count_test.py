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


def test_next_release_marks_only_open_rows_outside_scope(tmp_path):
    rows = (
        "| REQ-1 | t | ask | OPEN |  | ev | c | RC2 |  | feature | - |\n"
        "| REQ-2 | t | ask | DEV |  | ev | c | HANDOFF |  | issue | Medium |\n"
        "| REQ-3 | t | ask | DEV |  | ev | c | RC2 |  | issue | High |\n"
        "| REQ-4 | t | ask | DONE |  | ev | c | RC2 |  | feature | - |\n"
        "| REQ-5 | t | ask | OPEN |  | ev | c | not in RC2 scope |  | issue | Critical |\n"
        "| REQ-6 | t | ask | BLOCKED |  | ev | c | RC2 |  | issue | Low |\n"
    )
    text = HEAD + rows + "\n- REQ-2 | HANDOFF | DEV | ask\n- REQ-1 | RC2 | OPEN | ask\n"
    new, changed, opened = lp.next_release(text, {"REQ-1"})
    assert (changed, opened) == (2, 5)
    cells = {l.split(" | ")[0][2:]: l.split(" | ")[7] for l in new.splitlines() if l.startswith("| REQ-")}
    assert cells == {"REQ-1": "RC2", "REQ-2": "Next Release", "REQ-3": "RC2", "REQ-4": "RC2", "REQ-5": "not in RC2 scope", "REQ-6": "Next Release"}
    assert "- REQ-2 | Next Release | DEV | ask" in new and "- REQ-1 | RC2 | OPEN | ask" in new
    scope = tmp_path / "scope.txt"
    scope.write_text("REQ-1\n", encoding="utf-8")
    out = tmp_path / "l.md"
    out.write_text(text, encoding="utf-8")
    assert lp.main(["--next-release", str(scope), "--out", str(out)]) == 0
    assert out.read_text(encoding="utf-8") == new
