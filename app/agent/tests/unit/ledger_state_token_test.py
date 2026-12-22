"""D-C102-2: ledger_publish emits exactly one state token (OPEN, BUILDING, LOCAL, DEV, DONE, BLOCKED, OUT, SUPERSEDED) on every row, and --check fails without one."""
import importlib.util
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
_spec = importlib.util.spec_from_file_location("ledger_publish_state", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)

HEAD = "| REQ | Asked (UTC) | Ask | State | Lane / branch | Evidence | Live acceptance check |\n|---|---|---|---|---|---|---|\n"


def build_rows(rows, kinds=None):
    rows = ["| " + " | ".join(c.strip() for c in r[2:-2].split(" | ")) + " |" for r in rows]  # keep empty cells as real cells
    md, _ = lp.build(HEAD + "\n".join(rows) + "\n", set(), set(), kinds)
    return [line for line in md.splitlines() if line.startswith("| REQ-")]


def state_of(line):
    return line[2:-2].split(" | ")[3]


def test_row_without_token_fails_check(tmp_path, monkeypatch):  # must-fail
    out = tmp_path / "ledger.md"
    out.write_text("| REQ-1 | 11-10 | ask | Not Urgent |  | Not Done / 11-10 / x | check | RC2 |\n", encoding="utf-8")
    monkeypatch.setattr(lp, "OUT", out)
    assert len(lp.state_failures(out.read_text(encoding="utf-8"))) == 1
    assert lp.main(["--check", "--out", str(out)]) == 1
    out.write_text("| REQ-1 | 11-10 | ask | OPEN |  | ev | check | RC2 |\n", encoding="utf-8")
    assert lp.main(["--check", "--out", str(out)]) == 0


def test_legacy_words_map_to_one_token_and_are_kept():  # must-keep
    rows = ["| REQ-1 | 11-10 | a | Not Urgent |  | Not Done / 11-10 / wizard | c |",
            "| REQ-2 | 11-10 | a | In Progress (Urgent, Important) | lane | ev | c |",
            "| REQ-3 | 11-10 | a | Urgent | Important | In Progress | c |",
            "| REQ-4 | 11-10 | a | Done |  | ev | c |",
            "| REQ-5 | 11-10 | a | DECIDED |  | coordinator | c |",
            "| REQ-6 | 11-10 | a |  |  |  | c |",
            "| REQ-7 | 11-10 | a | DONE (live) | lane | ev | c |"]
    out = build_rows(rows)
    assert [state_of(r) for r in out] == ["OPEN", "BUILDING", "BUILDING", "DONE", "DONE", "OPEN", "DONE (live)"]
    assert "State as recorded: Not Urgent; Not Done / 11-10 / wizard" in out[0]
    assert "State as recorded: In Progress (Urgent, Important)" in out[1]
    assert lp.state_failures("\n".join(out)) == []
    assert build_rows(rows) == out  # deterministic


def test_kinds_drive_the_token():
    rows = ["| REQ-1 | 11-10 | a | Urgent |  | ev | c |", "| REQ-2 | 11-10 | a | OUT |  | ev | c |",
            "| REQ-3 | 11-10 | a | Not Urgent |  | ev | c |", "| REQ-4 | 11-10 | a | BLOCKED |  | ev | c |",
            "| REQ-5 | 11-10 | a | SUPERSEDED |  | ev | c |", "| REQ-6 | 11-10 | a | Done |  | ev | c |"]
    kinds = {"REQ-1": ("issue", "High", "closed"), "REQ-2": ("issue", "Low", "closed"), "REQ-3": ("feature", "-", "open"),
             "REQ-4": ("issue", "High", "open"), "REQ-5": ("issue", "Low", "closed"), "REQ-6": ("issue", "High", "open")}
    assert [state_of(r) for r in build_rows(rows, kinds)] == ["DONE", "OUT", "OPEN", "BLOCKED", "SUPERSEDED", "OPEN"]


TIMES_HEAD = "| REQ | Asked (UTC) | Ask | State | Lane / branch | Evidence | Live acceptance check | Release | Walk | Started (UTC) | Coded (UTC) |\n|---|---|---|---|---|---|---|---|---|---|---|\n"


def test_missing_started_or_coded_fails_check(tmp_path, monkeypatch):  # D-G44-2 must-fail
    out = tmp_path / "ledger.md"
    out.write_text(TIMES_HEAD + "| REQ-1 | 11-10 | ask | OPEN |  | ev | check | RC2 |  |  | - |\n", encoding="utf-8")
    monkeypatch.setattr(lp, "OUT", out)
    assert len(lp.time_failures(out.read_text(encoding="utf-8"))) == 1
    assert lp.main(["--check", "--out", str(out)]) == 1


def test_times_columns_published_and_pass_check(tmp_path, monkeypatch):  # D-G44-2 must-keep
    md, _ = lp.build(HEAD + "| REQ-1 | 11-10 | ask | OPEN |  | ev | check |\n| REQ-2 | 11-10 | ask | OPEN |  | ev | check |\n", set(), set(), None, {"REQ-1": ("2026-12-22T01:00:00Z", "2026-12-22T02:00:00Z")})
    rows = [l[2:-2].split(" | ") for l in md.splitlines() if l.startswith("| REQ-")]
    assert [r[-2:] for r in rows] == [["2026-12-22T01:00:00Z", "2026-12-22T02:00:00Z"], ["pre-tracking", "-"]]
    out = tmp_path / "ledger.md"
    out.write_text(md, encoding="utf-8")
    monkeypatch.setattr(lp, "OUT", out)
    assert lp.time_failures(md) == []
    assert lp.main(["--check", "--out", str(out)]) == 0
