import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import ledger_triage_check as check


def test_a_row_set_out_by_triage_with_no_decision_is_flagged():
    rows = ["| REQ-900 | Urgent | Important | OUT | triage: not in scope | note |"]
    assert check.triage_outs(rows) == [(1, "REQ-900")]


def test_a_row_set_out_by_an_owner_decision_passes():
    rows = ["| REQ-901 | Urgent | Important | OUT | Amr decided on 11-20 it is not wanted | note |",
            "| REQ-902 | Urgent | Important | OPEN | triage | note |"]
    assert check.triage_outs(rows) == []


def test_main_exits_non_zero_on_a_flagged_ledger(tmp_path, capsys):
    ledger = tmp_path / "ledger.md"
    ledger.write_text("| REQ-903 | Low | Low | OUT | triage | x |\n")
    assert check.main([str(ledger)]) == 1
    assert "REQ-903" in capsys.readouterr().out
