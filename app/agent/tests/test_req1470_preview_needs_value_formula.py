"""REQ-1470: no notebook that writes value_at_stake without a usable VALUE_AT_STAKE_FORMULA is launched as a preview run.
Before: the cell check that catches it ran only in a Genie round and was skipped when Genie stopped, and a re-preview of a stored notebook
(no Genie round) never ran it, so such a notebook was submitted and the run stopped with InspireOutcomeMissing at inspire_merge_run."""
import sys
import os

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "unit"))
from v140_implement_test import _FakeRunner, _fill, _flow_inspire, _spec, sdk_stub  # noqa: E402,F401

NO_FORMULA = "def run_use_case(scope='preview'):\n    frame = {'entity_id': ['a'], 'value_at_stake': [3.0]}\n    return {'status': 'written'}\n"
CONSTANT_ONLY = "WEEKS = 4\nVALUE_AT_STAKE_FORMULA = '{WEEKS:number} weeks'\n" + NO_FORMULA
WITH_FORMULA = "VALUE_AT_STAKE_FORMULA = '{margin:money} margin lost'\n" + NO_FORMULA
WRITTEN = ({"status": "written", "rows_written": 3}, 7, 101)


def _inspire_with(agent_ns, source, previews):
    inst = _flow_inspire(agent_ns, previews)
    inst._implement_genie_cells = lambda path, purpose: [("cell 3", source)]
    return inst


def _fill_and_preview(inst, agent_ns, runner, refill):
    return inst._implement_fill_and_preview("N01-U01", (5150, "N01-U01", 1), {"result_table": "main.inspire.churn_out"}, _spec(agent_ns)[0],
                                            None, "/W/nb", ["result_table", "run_profile"], runner, refill)[0]


@pytest.mark.parametrize("source", [NO_FORMULA, CONSTANT_ONLY])
def test_a_stored_notebook_without_a_usable_formula_is_not_launched_again(agent_ns, source):
    inst = _inspire_with(agent_ns, source, [])  # an empty queue: any launch raises IndexError
    outcome = _fill_and_preview(inst, agent_ns, None, False)
    assert outcome["status"] == "failed" and outcome["launched"] is False
    assert "VALUE_AT_STAKE_FORMULA" in outcome["error"] and outcome["error"].startswith("go/inspire did not run the notebook")


def test_a_stored_notebook_with_a_formula_is_launched(agent_ns):
    inst = _inspire_with(agent_ns, WITH_FORMULA, [WRITTEN])
    assert _fill_and_preview(inst, agent_ns, None, False)["status"] == "written"


def test_a_notebook_Genie_stopped_on_without_a_formula_is_not_launched(agent_ns):
    stopped = dict(_fill(), status="stopped", stop_reason="the history holds no rows to score")
    inst = _inspire_with(agent_ns, NO_FORMULA, [])
    outcome = _fill_and_preview(inst, agent_ns, _FakeRunner([{"exit": 0, "final": stopped}] * 3), True)
    assert outcome["status"] in ("failed", "stopped") and outcome.get("launched") is not True
