"""REQ-829: ledger rows carry a walk-verdict column; ledger_publish --check names an in-scope AMBER row without owner or brief."""
import importlib.util
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
_spec = importlib.util.spec_from_file_location("ledger_publish_829", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)

HEAD = "| REQ | Asked (UTC) | Ask | State | Lane / branch | Evidence | Live acceptance check | Release |\n|---|---|---|---|---|---|---|---|\n"


def fixture(tmp_path, amber_lane, amber_evidence):
    rows = [
        "| REQ-1 | 2026-12-01 | a | DONE | lane-a | Walk GREEN w1 2026-12-02 | c | RC2 |",
        f"| REQ-2 | 2026-12-01 | b | OPEN | {amber_lane} | {amber_evidence} | c | RC2 |",
        "| REQ-3 | 2026-12-01 | c | OPEN | lane-c | no walk | c | RC2 |",
    ]
    p = tmp_path / "ledger.md"
    p.write_text(HEAD + "\n".join(rows) + "\n", encoding="utf-8")
    return str(p)


def test_check_fails_and_names_amber_row_without_owner(tmp_path, capsys):
    assert lp.main(["--check", "--out", fixture(tmp_path, "", "Walk AMBER w1 2026-12-02 Re-queue: B1.md")]) != 0
    assert "REQ-2" in capsys.readouterr().out


def test_check_fails_when_amber_row_has_no_brief(tmp_path, capsys):
    assert lp.main(["--check", "--out", fixture(tmp_path, "lane-b", "Walk AMBER w1 2026-12-02")]) != 0
    assert "REQ-2" in capsys.readouterr().out


def test_check_passes_when_amber_row_has_owner_and_brief(tmp_path):
    assert lp.main(["--check", "--out", fixture(tmp_path, "lane-b", "Walk AMBER w1 2026-12-02 Re-queue: B1.md")]) == 0


def test_walk_verdict_column_reemitted_and_other_columns_unchanged():
    text = "| REQ-1 | 2026-12-01 | a | OPEN | lane-a | Walk AMBER w1 2026-12-02 | c |\n| REQ-2 | 2026-12-01 | b | OPEN | lane-b | none | c |\n"
    md, _ = lp.build(text, {"REQ-1"}, set())
    rows = [l for l in md.splitlines() if l.startswith("| REQ-")]
    assert rows[0] == "| REQ-1 | 2026-12-01 | a | OPEN | lane-a | Walk AMBER w1 2026-12-02 | c | RC2 | AMBER |"
    assert rows[1] == "| REQ-2 | 2026-12-01 | b | OPEN | lane-b | none | c | not in RC2 scope |  |"
    assert "| Release | Walk |" in md
