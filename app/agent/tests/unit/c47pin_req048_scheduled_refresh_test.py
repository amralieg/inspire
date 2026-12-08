"""REQ-048 pin: a scheduled refresh never re-sorts the whole table for a full first run, and a run past its budget stops with a reason."""
import pytest

from scheduled_refresh_hang_test import FakeSession, HangingSession, _hung_step, _records_scope
from v130_genie_run_controls_test import _controls


def test_req048_full_first_run_has_no_global_sort(fresh_ns):
    fresh_ns["INSPIRE_SCOPE"], fresh_ns["INSPIRE_RUN_LOG"] = _records_scope(500), {}
    spark = FakeSession(rows=30)
    fresh_ns["inspire_read_source"]("main.sales.orders", spark=spark)
    assert spark.frames[0].sorted_calls == 0


def test_req048_a_run_past_its_budget_stops_with_a_reason_and_interrupts(agent_ns):
    ns, _call = _controls(agent_ns)
    session = HangingSession()
    with pytest.raises(BaseException) as caught:
        ns["inspire_run_use_case"](lambda: _hung_step(session), session, seconds=0.2)
    assert type(caught.value).__name__ == "InspireRunStop" and "choose a smaller First run" in str(caught.value)
    assert session.interrupted is True
