"""REQ-829, REQ-671: ledger_publish --check fails while an in-scope row is walked AMBER or RED without an owner and a re-queue brief."""
import importlib.util
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
# Own module instance, so this file cannot pre-empt the private-names setup of ledger_leak_gate_test.py.
_spec = importlib.util.spec_from_file_location("ledger_publish_walk", APP / "scripts" / "ledger_publish.py")
lp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lp)


def row(evidence, lane="lane-x", release="RC2"):
    return f"| REQ-1 | 2026-12-01 | ask | OPEN | {lane} | {evidence} | check | {release} |"


def test_amber_without_owner_fails():
    assert len(lp.walk_gate_failures(row("Walk AMBER w1 2026-12-02", lane=""))) == 1
    assert len(lp.walk_gate_failures(row("Walk RED w1 2026-12-02 Re-queue: W49", lane=""))) == 1
    assert len(lp.walk_gate_failures(row("Walk AMBER w1 2026-12-02"))) == 1  # owner but no brief


def test_amber_with_owner_and_brief_passes():
    assert lp.walk_gate_failures(row("Walk AMBER w1 2026-12-02; Re-queue: W49_gate.md")) == []


def test_green_and_untagged_and_out_of_scope_pass():
    assert lp.walk_gate_failures(row("Walk GREEN w1 2026-12-02", lane="")) == []
    assert lp.walk_gate_failures(row("old evidence, no walk tag", lane="")) == []
    assert lp.walk_gate_failures(row("Walk AMBER w1 2026-12-02", lane="", release="not in RC2 scope")) == []
    assert lp.walk_of("Walk AMBER w1 2026-12-02") == ("AMBER", "w1", "2026-12-02")


def test_check_exit_code(tmp_path, monkeypatch, capsys):
    out = tmp_path / "ledger.md"
    out.write_text(row("Walk AMBER w1 2026-12-02", lane=""), encoding="utf-8")
    monkeypatch.setattr(lp, "OUT", out)
    assert lp.main(["--check"]) == 1
    out.write_text(row("Walk GREEN w1 2026-12-02"), encoding="utf-8")
    assert lp.main(["--check"]) == 0


import re

LEDGER = APP / "docs" / "requirements" / "ledger.md"
WALK_GAP = re.compile(r"walk[\s-]+(?:is[\s-]+|still[\s-]+)?(?:owed|pending|needed)|NEEDS-WALK|NOT-WALKABLE|not[\s-]+(?:yet[\s-]+)?(?:live[\s-]*)?walked|owes?[\s-]+an?[\s-]+(?:live[\s-]+)?walk|unwalked", re.I)
CHECKED = re.compile(r'walk-checked: "([^"]+)"')


def ledger_rows():
    return [line[2:-2].split(" | ") for line in LEDGER.read_text(encoding="utf-8").splitlines() if re.match(r"^\| (REQ|D)-", line)]


def test_no_done_row_says_walk_owed():
    bad = []
    for c in ledger_rows():
        if not c[3].upper().startswith("DONE"):
            continue
        text = " / ".join(c[4:7])
        checked = CHECKED.search(text)
        before = text[:checked.start()] if checked else text
        if not WALK_GAP.search(before):
            continue
        ok = checked and checked.group(1) in before and re.search(r"PASS|SUCCESS|live walk", checked.group(1))
        if not ok:
            bad.append(c[0])
    assert bad == []


def test_handoff_section_matches_publish_rule():
    rows = ledger_rows()
    want = [c for c in rows if c[7] == lp.RELEASE_HANDOFF or (c[7] == lp.RELEASE_RC2 and not c[3].upper().startswith("DONE"))]
    text = LEDGER.read_text(encoding="utf-8")
    section = text[text.index("## Hand-off"):text.index("## Ledger")]
    listed = re.findall(r"^- (.+?) \| (RC2|HANDOFF) \| (.*?) \| ", section, re.M)
    assert sorted(listed) == sorted((c[0], c[7], c[3] or "no state") for c in want)
    for area, _ in lp.AREAS + (("Other", ""),):
        n = sum(1 for c in want if lp.area_of(c[2], c[4]) == area)
        assert (f"### {area} ({n})" in section) == (n > 0)
    assert (f"Hand-off totals: {len(want)} rows ({sum(c[7] == lp.RELEASE_HANDOFF for c in want)} HANDOFF, "
            f"{sum(c[7] == lp.RELEASE_RC2 for c in want)} RC2 not DONE).") in section


def test_ledger_totals_line_matches_table():
    text = LEDGER.read_text(encoding="utf-8")
    section = text[text.index("## Hand-off"):text.index("\n## Ledger\n")]
    assert lp.table_totals(text).strip() in section.splitlines()
    assert len(re.findall(r"^Ledger totals: ", section, re.M)) == 1


def test_refresh_rewrites_the_handoff_section_from_the_table(tmp_path):
    text = LEDGER.read_text(encoding="utf-8")
    head, table = text.split("\n## Ledger\n", 1)
    row = next(line for line in table.splitlines() if re.match(r"^\| (REQ|D)-", line) and line[2:-2].split(" | ")[7] == lp.RELEASE_RC2)
    cells = row[2:-2].split(" | ")
    stale = "| " + " | ".join(cells[:3] + ["BLOCKED zz"] + cells[4:]) + " |"
    out = tmp_path / "ledger.md"
    out.write_text(head + "\n## Ledger\n" + table.replace(row, stale, 1), encoding="utf-8")
    assert lp.main(["--refresh-totals", "--out", str(out)]) == 0
    refreshed = out.read_text(encoding="utf-8")
    section = refreshed[refreshed.index("## Hand-off"):refreshed.index("\n## Ledger\n")]
    assert f"- {cells[0]} | RC2 | BLOCKED zz | " in section
    assert lp.table_totals(refreshed).strip() in section.splitlines()
