import importlib.util
import pathlib

SPEC = importlib.util.spec_from_file_location("conduct_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "conduct_check.py")
cc = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(cc)

HEAD = "| REQ | Asked | Ask | State | Lane | Evidence | Live | Rel | Walk | Kind | Sev |\n|---|---|---|---|---|---|---|---|---|---|---|\n"


def test_an_empty_acceptance_takes_the_ask_and_a_row_with_neither_is_flagged():
    row = ["REQ-9", "d", "the ask", "OPEN", "l", "e", "", "r", "w", "issue", "Low"]
    assert cc.acceptance_of(row) == "the ask"
    got = cc.ledger_problems((HEAD + "| REQ-9 | d | | OPEN | l | e | | r | w | issue | Low |\n| REQ-8 | d | the ask | OPEN | l | e | | r | w | issue | Low |\n").splitlines())
    assert [p for _, p in got] == ["REQ-9: no acceptance and no ask to take its place"]
