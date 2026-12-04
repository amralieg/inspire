"""RC7W-W6b-05: the row-count note ("nothing is missing and there is nothing to fix") is information, so it lands in notes, not Warnings."""
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
SERVER = os.path.join(os.path.dirname(os.path.dirname(TESTS)), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_sql  # noqa: E402

RECORDS = ("records", "records")


def test_the_row_count_note_is_information_not_a_warning(agent_ns):
    page = {"id": "p1", "layout": "monitor_triage", "records": {"key": "record_key"}}
    _short, [note] = shell_sql.row_shortfalls(page, {RECORDS: 10}, {RECORDS: 10})
    assert note.endswith(agent_ns["IMPLEMENT_RULE_NOTE_TAIL"]), note
    assert agent_ns["implement_genie_note_split"]([note]) == ([], [note])


def test_the_app_check_notes_are_split_into_warnings_and_notes():
    with open(os.path.join(os.path.dirname(TESTS), "..", "agent", "inspire_lib.py"), encoding="utf-8") as handle:
        source = handle.read().replace("'", '"')
    assert 'told, info = implement_genie_note_split(list(not_done) + asked + (context.get("check_notes") or {}).pop(label, []))' in source
