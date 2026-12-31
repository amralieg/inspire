"""REQ-591: a use case is shown the moment it is discovered inside a batch; a repeat of a shown decision is not shown twice,
and every kept use case still gets its card after the global dedup. Runs the real _generate_use_case_reply / _emit_use_case_card."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "unit"))
from g591_stream_use_cases_test import _build, _record, _reply, _reply_for, HEADER  # noqa: E402


def _ids(obj):
    return [c["result_json"]["use_cases"][0]["use_case_id"] for c in obj.cards]


def test_repeat_decision_is_not_shown_twice_and_missing_card_is_recovered_for_a_kept_row(agent_ns):
    same = _record(1).replace('"UC-01"', '"UC-02"')  # same name, tables and technique as use case 1: one decision
    text = "```csv\n" + HEADER + "\n" + _record(1) + "\n" + same + "\n" + _record(3) + "\n```"
    obj = _build(agent_ns, text)
    _raw, emitted = _reply_for(obj)
    assert _ids(obj) == ["AI-01-U01", "AI-01-U03"], "the repeat of use case 1 is not shown a second time"
    assert emitted == {"AI-01-U01", "AI-01-U02", "AI-01-U03"}, "the repeat is still a streamed row of the batch"
    # the global dedup keeps the repeat after all: its card must still reach the board, once
    kept = obj._parse_llm_csv_response(agent_ns["clean_csv_response"](text), "[t]")
    for n, row in enumerate(kept, 1):
        row["No"] = row["stream_id"] = f"AI-01-U0{n}"
    obj._emit_missing_cards(kept)
    assert sorted(_ids(obj)) == ["AI-01-U01", "AI-01-U02", "AI-01-U03"]
    obj._emit_missing_cards(kept)
    assert len(obj.cards) == 3, "a second pass shows nothing twice"


def test_must_keep_a_row_that_fails_the_table_check_is_never_shown(agent_ns):
    obj = _build(agent_ns, _reply(3))
    obj._validate_use_case_tables = lambda rows, schema, prefix: (False, [], [])
    _reply_for(obj)
    assert obj.cards == [], "a use case on tables that do not exist must not reach the board"
