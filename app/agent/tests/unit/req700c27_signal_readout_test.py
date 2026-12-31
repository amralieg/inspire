"""REQ-700-c27: the signal-column gate (REQ-413 R6) reaches the results as a readout, not only the log."""
import importlib.util
import os

_spec = importlib.util.spec_from_file_location("req413_table_coverage_test", os.path.join(os.path.dirname(__file__), "req413_table_coverage_test.py"))
_base = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_base)


def _run(agent_ns):
    details = _base._bakehouse()
    categories = {_base._fqtn("bakehouse", t): ("TRANSACTIONAL" if t in _base.BAKE_TX else "MASTER") for t in _base.BAKE_TX | _base.BAKE_MASTERS}
    obj = _base._obj(agent_ns, data_category_map=categories)
    ucs = [_base._uc([_base._fqtn("bakehouse", "sales_transactions")], text="Total the totalPrice per franchiseID by dateTime.")]
    obj._signal_column_gap_tables(ucs, details)
    return obj


def test_results_carry_the_tables_and_columns_no_use_case_names(agent_ns):
    keys = _run(agent_ns)._v130_results_keys()
    gaps = keys["signal_column_gaps"]
    assert "email_address" in gaps[_base._fqtn("bakehouse", "sales_customers")]
    assert {"latitude", "longitude"} <= set(gaps[_base._fqtn("bakehouse", "sales_suppliers")])


def test_no_gap_leaves_the_results_without_the_readout(agent_ns):
    obj = _run(agent_ns)
    obj.signal_column_gaps = {}
    assert "signal_column_gaps" not in obj._v130_results_keys()


def test_a_later_round_with_no_gaps_keeps_the_earlier_rounds_gaps(agent_ns):
    obj = _run(agent_ns)
    obj._signal_column_gap_tables([], [])  # the next catch-all round finds nothing
    gaps = obj._v130_results_keys()["signal_column_gaps"]
    assert "email_address" in gaps[_base._fqtn("bakehouse", "sales_customers")]
