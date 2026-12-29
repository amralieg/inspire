import os
import re

LEDGER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "docs", "requirements", "ledger.md")


def _rows():
    with open(LEDGER, encoding="utf-8") as f:
        return [line for line in f if line.startswith("| REQ-")]


def test_the_s09_and_s12_latency_follow_ups_of_req0875_are_ledger_rows():
    by_id = {line.split("|")[1].strip(): line for line in _rows()}
    for follow_up, what in (("REQ-0875-S09", r"S09.*20 s"), ("REQ-0875-S12", r"S12.*84 s")):
        assert follow_up in by_id, f"{follow_up} is not in the ledger"
        row = by_id[follow_up]
        assert "REQ-0875" in row and re.search(what, row), follow_up
        assert row.split("|")[4].strip() == "OPEN", "a follow-up is open until measured inside its budget"
