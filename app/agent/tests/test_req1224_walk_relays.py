import datetime
import os
import sys

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
sys.path.insert(0, SCRIPTS)
import conduct_check  # noqa: E402
from walk_row_check import check  # noqa: E402

TODAY = datetime.date(2026, 12, 20)
RELAYS = (
    ("REQ-1207", "Relay walk078b WAITING walk <id> (rows R01-R09 both viewports)", "walk-waiting-past-age"),
    ("REQ-1214", "walk527 relay: REQ-527/543 walk <id> WAITING on generated App", "walk-waiting-past-age"),
    ("REQ-1224", "walkf608 relay: R01 PASS; REQ-C65-005 has no ledger row", "relay-names-id-without-row"),
    ("REQ-1203", "walkc47 relay WAITING; REQ-C47-004 has no public ledger row", "relay-names-id-without-row"),
)


def row(rid, text, state="BUILDING", date="2026-12-15"):
    return f"| {rid} | {date} | {text} | {state} | In Progress |\n"


def test_relays_flagged_through_the_conduct_gate():
    for rid, text, rule in RELAYS:
        assert f"{rid}: {rule}" in conduct_check.text_gates(row(rid, text), "", None, TODAY)["walk_row_check"]


def test_relay_naming_an_id_with_a_ledger_row_or_closed_or_fresh_is_not_flagged():
    text = "walkf608 relay: REQ-C65-005 has no ledger row"
    known = row("REQ-1224", text) + row("REQ-C65-005", "an ask", "DONE", "2026-12-01")
    assert "relay-names-id-without-row" not in [n for _, n in check(known, TODAY)]
    assert "relay-names-id-without-row" not in [n for _, n in check(row("REQ-1224", text, "DONE"), TODAY)]
    assert check(row("REQ-1207", "walk WAITING", date="2026-12-20"), TODAY) == []


GATED = (
    ("REQ-1384", "relay dispatched walk445j gated on runs", "dispatch-gated-on-runs"),
    ("REQ-1386", "walkguard WAITING R06 not run; cleanup owed", "cleanup-owed"),
    ("REQ-1390", "Cancel stuck walk runs", "stuck-run-not-cancelled"),
)


def test_req1384_1386_1390_rules_flagged_through_the_conduct_gate():
    for rid, text, rule in GATED:
        assert f"{rid}: {rule}" in conduct_check.text_gates(row(rid, text), "", None, TODAY)["walk_row_check"]
        assert f"{rid}: {rule}" not in conduct_check.text_gates(row(rid, "done and closed"), "", None, TODAY)["walk_row_check"]


def test_req1224_ledger_has_a_row_for_req_c65_005_so_walks_can_check_it():
    ledger = open(os.path.join(os.path.dirname(SCRIPTS), "docs", "requirements", "ledger.md"), encoding="utf-8").read()
    assert any(line.startswith("| REQ-C65-005 |") for line in ledger.splitlines())
    both = row("REQ-1224", RELAYS[2][1]) + "".join(l + "\n" for l in ledger.splitlines() if l.startswith("| REQ-C65-005 |"))
    assert "relay-names-id-without-row" not in [n for _, n in check(both, TODAY)]
