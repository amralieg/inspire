"""REQ-212: the answer note never says "counted N for every row of every run", and the off-scope refusal is polite and names what to ask.
The check runs on planted stubs with the old wording (caught) and on the real shell_agent (kept)."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rc2_ask_wording_test  # noqa: E402,F401  (puts the shell server on sys.path)
import shell_agent  # noqa: E402

RESULT = {"sql": "SELECT COUNT(*) AS transactions FROM inspire_kinds_rc7._inspire.sales_transactions", "rows": [{"transactions": 3333}]}


def wording_violations(note, refusal):
    found = []
    if "every row of every run" in note:
        found.append("confusing note")
    if refusal.strip() == "This is not related to this use case." or "Ask about" not in refusal:
        found.append("terse refusal")
    return found


def test_planted_old_wording_is_caught():
    assert wording_violations("counted 3,333 for every row of every run", "This is not related to this use case.") == ["confusing note", "terse refusal"]


def test_real_note_and_refusal_keep_the_plain_wording():
    note = shell_agent.genie_note("There are 3,333 sales transactions in total.", RESULT)
    assert wording_violations(note, shell_agent.refusal_text([])) == []
