import importlib.util
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]
_spec = importlib.util.spec_from_file_location("ledger_conduct_check", APP / "scripts" / "ledger_conduct_check.py")
lc = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lc)

ROW = "| {id} | 2026-12-15 | {ask} | {state} |  | State as recorded: x | {rec} | not in RC2 scope |  | issue | High |"


def rows(*specs):
    return "\n".join(ROW.format(**s) for s in specs)


def test_open_row_with_superseded_state_is_flagged():
    text = rows(dict(id="REQ-1", ask="walker report", state="OPEN", rec="Superseded: SUPERSEDED [dup]"))
    assert [(r[1]) for r in lc.findings(text)] == ["REQ-1"]


def test_waiting_walker_and_eta_claim_on_open_rows_are_flagged():
    text = rows(dict(id="REQ-2", ask="walk WAITING <id>", state="OPEN", rec="In Progress"),
                dict(id="REQ-3", ask="GO, ETA RC 21:00Z", state="OPEN", rec="In Progress"))
    assert [r[1] for r in lc.findings(text)] == ["REQ-2", "REQ-3"]


def test_done_rows_and_plain_open_rows_pass(tmp_path):
    text = rows(dict(id="REQ-4", ask="walker WAITING", state="DONE", rec="Done"),
                dict(id="REQ-5", ask="a plain ask", state="OPEN", rec="In Progress"))
    assert lc.findings(text) == []
    p = tmp_path / "l.md"
    p.write_text(text)
    assert lc.main([str(p)]) == 0
