"""REQ-700-c27 (REQ-413 R6): the signal-column gate skips technical tables and reads every use-case text field."""
import importlib.util
import os

_spec = importlib.util.spec_from_file_location("req413_table_coverage_test", os.path.join(os.path.dirname(__file__), "req413_table_coverage_test.py"))
_base = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_base)


def _setup(agent_ns, technical=None):
    details = _base._bakehouse() + [("samples", "bakehouse", "dim_date", "approved", "boolean", "")]
    categories = {_base._fqtn("bakehouse", t): ("TRANSACTIONAL" if t in _base.BAKE_TX else "MASTER") for t in _base.BAKE_TX | _base.BAKE_MASTERS}
    categories[_base._fqtn("bakehouse", "dim_date")] = technical or "TECHNICAL"
    return details, _base._obj(agent_ns, data_category_map=categories)


def test_a_technical_table_with_a_signal_column_is_never_a_gap(agent_ns):
    details, obj = _setup(agent_ns)
    gaps = obj._signal_column_gap_tables([_base._uc([_base._fqtn("bakehouse", "sales_transactions")], text="Total totalPrice.")], details)
    assert _base._fqtn("bakehouse", "dim_date") not in gaps
    assert _base._fqtn("bakehouse", "dim_date") not in obj.signal_column_gaps


def test_the_same_table_as_a_business_table_is_a_gap(agent_ns):
    details, obj = _setup(agent_ns, technical="MASTER")
    gaps = obj._signal_column_gap_tables([_base._uc([_base._fqtn("bakehouse", "sales_transactions")], text="Total totalPrice.")], details)
    assert _base._fqtn("bakehouse", "dim_date") in gaps, "an unnamed approved flag on a business table is a gap"


def test_a_column_named_only_in_the_use_case_name_clears_its_gap(agent_ns):
    details, obj = _setup(agent_ns, technical="MASTER")
    uc = _base._uc([_base._fqtn("bakehouse", "sales_transactions")], text="Total totalPrice.")
    uc["Name"] = "Approved supplier check"
    assert _base._fqtn("bakehouse", "dim_date") in obj._signal_column_gap_tables([_base._uc([], text="x")], details)
    obj.signal_column_gaps = {}
    assert _base._fqtn("bakehouse", "dim_date") not in obj._signal_column_gap_tables([uc], details)
