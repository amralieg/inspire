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


# REQ-1106: the flat finding rides in the same round as the layout findings.
from v218_mvp_gates_test import _network_page, _page_file, shell_core, shell_sql  # noqa: E402


class _Core:
    flat_measures = staticmethod(shell_core.flat_measures)
    flat_chart_texts = staticmethod(shell_core.flat_chart_texts)


def _early(agent_ns, values):
    page = _network_page(agent_ns)
    page["charts"][-1]["id"] = "b1"
    return shell_sql, page, (lambda sql: [{"x": f"g{i}", "y0": v} for i, v in enumerate(values)])


def test_a_flat_non_zero_chart_is_reported_early(agent_ns):
    sql_mod, page, read = _early(agent_ns, [5, 5, 5])
    found = agent_ns["implement_flat_chart_problems"](page, sql_mod, _Core, read)
    [mine] = [f for f in found if f.startswith("chart b1 ")]
    assert "so it ranks nothing" in mine and "(5)" in mine, found


@pytest.mark.parametrize("values", [[5, 6, 7], [0, 0, 0]])
def test_a_chart_that_differs_or_is_all_zero_is_left_to_the_app_check(agent_ns, values):
    sql_mod, page, read = _early(agent_ns, values)
    assert agent_ns["implement_flat_chart_problems"](page, sql_mod, _Core, read) == []


def test_an_unreadable_chart_is_left_to_the_app_check(agent_ns):
    sql_mod, page, _read = _early(agent_ns, [5, 5])

    def boom(sql):
        raise RuntimeError("no table yet")

    assert agent_ns["implement_flat_chart_problems"](page, sql_mod, _Core, boom) == []


def test_the_flat_finding_comes_with_the_layout_findings_in_round_one(agent_ns, tmp_path):
    page = _network_page(agent_ns)
    page["charts"][-1]["id"] = "b1"
    with pytest.raises(RuntimeError) as raised:
        _page_file(agent_ns, tmp_path, page, (1, 3), flat_rows=[{"x": "a", "y0": 5}, {"x": "b", "y0": 5}])
    text = str(raised.value)
    assert "sits in the charts section" in text and "so it ranks nothing" in text, text


# REQ-1106: the early check reads each chart at the App check's default filter values (the date_range default), not over all time.
def _dated(agent_ns, in_window, whole):
    page = _network_page(agent_ns)
    page["charts"][-1].update(id="b1", dataset="records", x={"column": "node", "kind": "category"},
                              y=[{"expression": "COUNT(*)", "label": "Items", "format": "number"}])
    seen = []

    def read(sql):
        seen.append(sql)
        if "MIN(" in sql:
            return [{"low": "2023-01-01", "high": "2024-12-31"}]
        rows = in_window if "BETWEEN" in sql else whole
        return [{"x": f"g{i}", "y0": v} for i, v in enumerate(rows)]

    return page, read, seen


def test_a_chart_flat_only_over_all_time_is_not_reported(agent_ns):
    page, read, seen = _dated(agent_ns, in_window=[5, 6, 7], whole=[5, 5, 5])
    assert not [f for f in agent_ns["implement_flat_chart_problems"](page, shell_sql, _Core, read) if f.startswith("chart b1 ")]
    assert any("BETWEEN DATE '2024-01-01' AND DATE '2024-12-31'" in sql for sql in seen), seen


def test_a_chart_flat_in_the_default_window_is_reported(agent_ns):
    page, read, _seen = _dated(agent_ns, in_window=[5, 5, 5], whole=[5, 6, 7])
    [mine] = [f for f in agent_ns["implement_flat_chart_problems"](page, shell_sql, _Core, read) if f.startswith("chart b1 ")]
    assert "so it ranks nothing" in mine and "(5)" in mine
