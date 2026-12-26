import importlib.util
import logging
import os

_spec = importlib.util.spec_from_file_location("req413_table_coverage_test", os.path.join(os.path.dirname(__file__), "req413_table_coverage_test.py"))
_base = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_base)


def _run(agent_ns, text, caplog):
    details = _base._bakehouse()
    obj = _base._obj(agent_ns)
    with caplog.at_level(logging.INFO, logger="req413_table_coverage"):
        gaps = obj._signal_column_gap_tables([_base._uc([_base._fqtn("bakehouse", "sales_transactions")], text=text)], details)
    return gaps, [r.getMessage() for r in caplog.records]


def test_a_gate_run_with_no_gap_still_writes_its_own_line(agent_ns, caplog):
    cols = " ".join(str(d[3]) for d in _base._bakehouse())
    gaps, lines = _run(agent_ns, cols, caplog)
    assert not gaps
    assert any(m.startswith("[SIGNAL-COLUMN] ") and "checked" in m for m in lines), lines
    assert not any("[SIGNAL-COLUMN FIRED]" in m for m in lines)


def test_a_gate_run_with_a_gap_keeps_the_fired_line_and_no_clean_line(agent_ns, caplog):
    gaps, lines = _run(agent_ns, "nothing", caplog)
    assert gaps
    assert any("[SIGNAL-COLUMN FIRED]" in m for m in lines)
    assert not any(m.startswith("[SIGNAL-COLUMN] ") for m in lines)
