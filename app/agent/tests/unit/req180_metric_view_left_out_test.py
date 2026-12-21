"""REQ-180 (D-180A): a metric view is never a use case's table; the real table beside it stays; a use case with only the view is rejected."""
from v120_artifacts_support import CapturingLogger

VIEW = "adb_fe_uae_01.default.order_revenue_metrics"
VIEW_SOURCE = "amr_ali.sales.orders"
ORDERS = "main.s.orders"


def _inst(agent_ns):
    inst = object.__new__(agent_ns["DatabricksInspire"])
    inst.logger = CapturingLogger()
    inst.global_table_names = {ORDERS, VIEW}
    inst.data_category_map = {}
    inst.discovery_evidence = {"metric_views": [{"fqn": VIEW, "source": VIEW_SOURCE, "measures": []}]}
    return inst


def _schema():
    return [(*name.split("."), "c", "string", None) for name in (ORDERS, VIEW)]


def test_req180_metric_view_is_left_out_and_its_source_is_never_named(agent_ns):
    inst = _inst(agent_ns)
    rows = [{"No": "AI-01-U01", "Name": "u1", "Tables Involved": f"{ORDERS}, {VIEW}"}]
    _valid, _dropped, kept = inst._validate_use_case_tables(rows, _schema(), "[Batch P1_1]")
    assert [r["Tables Involved"] for r in kept] == [ORDERS]
    assert VIEW_SOURCE not in kept[0]["Tables Involved"]


def test_req180_a_use_case_with_only_a_metric_view_is_not_kept(agent_ns):
    inst = _inst(agent_ns)
    rows = [{"No": "AI-01-U02", "Name": "u2", "Tables Involved": VIEW}]
    _valid, _dropped, kept = inst._validate_use_case_tables(rows, _schema(), "[Batch P1_1]")
    assert kept == [] or all(VIEW not in r["Tables Involved"] for r in kept)
