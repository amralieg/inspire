import pytest

from req249_python_repr_guard_test import DUMP, PLAIN, _Frame


def _refuses_dump(guard):
    frame = _Frame([("use_case_id", "string"), ("ai_facts", "string")],
                   [{"use_case_id": "N01", "ai_facts": PLAIN}, {"use_case_id": "N01", "ai_facts": DUMP}])
    try:
        guard(frame, "the result frame for main.s.out")
    except ValueError:
        return True
    return False


def test_req249_must_keep_the_real_guard_refuses_a_row_explanation_dump(agent_ns):
    assert _refuses_dump(agent_ns["inspire_require_no_python_repr"]) is True


def test_req249_must_fail_a_guard_that_lets_the_dump_through_is_caught(agent_ns):
    assert _refuses_dump(lambda frame, where: None) is False
