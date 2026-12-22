"""D-180A (Amr chose 1A "Drop them"): Discover never puts a metric view into a use case's tables. Row-named guard: the check runs the
real validator on the shipped notebook (must-keep) and the same check on an unshared namespace whose validator has the drop removed
(planted must-fail), so the check is proven to catch the old "metric view stays a related source" contract."""
from v120_artifacts_support import CapturingLogger

VIEW = "main.s.order_metrics"
ORDERS = "main.s.orders"


def _inst(ns):
    inst = object.__new__(ns["DatabricksInspire"])
    inst.logger = CapturingLogger()
    inst.global_table_names = {ORDERS, VIEW}
    inst.data_category_map = {}
    inst.discovery_evidence = {"metric_views": [{"fqn": VIEW, "source": "main.s.raw_orders", "measures": []}]}
    return inst


def _kept_tables(ns):
    schema = [(*name.split("."), "c", "string", None) for name in (ORDERS, VIEW)]
    rows = [{"No": "AI-01-U01", "Name": "Use case", "Tables Involved": f"{ORDERS}, {VIEW}"}]
    return _inst(ns)._validate_use_case_tables(rows, schema, "[Batch P1_1]")[2][0]["Tables Involved"]


def test_d180a_real_validator_drops_the_metric_view_and_keeps_the_table(agent_ns):
    assert _kept_tables(agent_ns) == ORDERS


def test_d180a_planted_validator_that_keeps_the_view_is_caught(fresh_ns):
    # Planted: the validator passes every row through, as before D-180A. The same check must see the view and fail.
    def keeps_everything(self, parsed_rows, full_schema_details, log_prefix):
        return True, [], parsed_rows

    fresh_ns["DatabricksInspire"]._validate_use_case_tables = keeps_everything
    assert _kept_tables(fresh_ns) != ORDERS
    assert VIEW in _kept_tables(fresh_ns)
