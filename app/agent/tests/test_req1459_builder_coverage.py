import importlib.util
import os

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
spec = importlib.util.spec_from_file_location("builder_coverage_check", os.path.join(SCRIPTS, "builder_coverage_check.py"))
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

LEDGER = "\n".join([
    "| REQ-1 | Urgent | Important | OPEN |  | ask |  |  |  | feature | Medium |",
    "| REQ-2 | Urgent | Important | BUILDING |  | ask |  |  |  | issue | High |",
    "| REQ-3 | Urgent | Important | OPEN |  | ask |  |  |  | issue | Low |",
    "| REQ-4 | Urgent | Important | DONE |  | ask |  |  |  | feature | Medium |",
])


def test_open_features_and_open_high_issues_are_the_rows_that_need_a_builder():
    assert mod.open_rows(LEDGER) == ["REQ-1", "REQ-2"]


def test_a_row_the_beat_does_not_name_is_flagged_and_exits_1(tmp_path, capsys):
    ledger, beat = tmp_path / "l.md", tmp_path / "b.md"
    ledger.write_text(LEDGER)
    beat.write_text("ft1 REQ-1 building")
    assert mod.main(["--ledger", str(ledger), "--beat", str(beat)]) == 1
    assert capsys.readouterr().out.strip() == "REQ-2: open row with no builder named in the beat"
    beat.write_text("REQ-1 REQ-2")
    assert mod.main(["--ledger", str(ledger), "--beat", str(beat)]) == 0
