"""REQ-1106 REQ-1018: a chart the App check sends back as 'ranks nothing' is sent to Genie with the two ways to fix it (another column
or another chart kind), not only the finding. The finding text itself stays as pinned in v141_app_shell_test.py."""
import os
import sys

import pytest

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from v140_implement_test import _FakeRunner, _loop_inspire, LOOP_CONTEXT  # noqa: E402

FLAT = ("the App was run at its default filters and page p1: chart c1 gives every group the same Items (5) at the default filters, "
        "so it ranks nothing; chart a measure that differs across the groups")


def _second_prompt(agent_ns, tmp_path, said):
    inst = _loop_inspire(agent_ns, tmp_path)
    runner = _FakeRunner([{"exit": 0}, {"exit": 0}])
    calls = []

    def deploy(work):
        calls.append(work)
        if len(calls) == 1:
            raise RuntimeError(said)
        return {"app_id": "a1"}

    inst._implement_genie_loop(LOOP_CONTEXT, runner, "App", "write it", deploy)
    return runner.prompts[1]


def test_a_flat_chart_finding_offers_another_column_or_another_kind(agent_ns, tmp_path):
    prompt = _second_prompt(agent_ns, tmp_path, FLAT)
    assert "so it ranks nothing" in prompt
    assert "a different column" in prompt and "a different kind" in prompt, prompt[-900:]


def test_another_failure_is_not_given_the_flat_chart_note(agent_ns, tmp_path):
    prompt = _second_prompt(agent_ns, tmp_path, "chart c1 sits in the wrong section")
    assert "a different kind" not in prompt, "the note belongs to the flat finding only (must-keep)"


def test_a_flat_bar_chart_is_still_flagged():
    from v141_app_shell_test import shell_core
    bar = {"type": "bar", "x": {"column": "c", "kind": "category"}, "y": [{"label": "Items", "expression": "COUNT(*)"}]}
    assert shell_core.flat_measures(bar, [{"x": "a", "y0": 5}, {"x": "b", "y0": 5}]) == [("Items", 5)]
