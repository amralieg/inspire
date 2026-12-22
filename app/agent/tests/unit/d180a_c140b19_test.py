from v120_artifacts_support import CapturingLogger

VIEW = "adb_fe_uae_01.default.order_revenue_metrics"
VIEW_SOURCE = "amr_ali.sales.orders"
ORDERS = "main.s.orders"


def _inst(agent_ns, known_view):
    inst = object.__new__(agent_ns["DatabricksInspire"])
    inst.logger = CapturingLogger()
    inst.global_table_names = {ORDERS, VIEW, VIEW_SOURCE}
    inst.data_category_map = {}
    inst.discovery_evidence = {"metric_views": [{"fqn": VIEW, "source": VIEW_SOURCE, "measures": []}]} if known_view else None
    return inst


def _schema():
    return [(*name.split("."), "c", "string", None) for name in (ORDERS, VIEW, VIEW_SOURCE)]


def _row(no, tables):
    return {"No": no, "Name": f"Use case {no}", "Tables Involved": tables}


def _leaks(agent_ns, known_view):
    inst = _inst(agent_ns, known_view)
    _valid, _dropped, kept = inst._validate_use_case_tables([_row("N1", f"{ORDERS}, {VIEW}"), _row("N2", VIEW)], _schema(), "[Batch P1_1]")
    grounded, _gone = inst._phaseQ1_validate_grounding([_row("N3", f"{ORDERS}, {VIEW}"), _row("N4", VIEW)], _schema())
    named = [t for uc in [*kept, *grounded] for t in str(uc["Tables Involved"]).replace(" ", "").split(",")]
    return VIEW in named or [uc["No"] for uc in kept] != ["N1"] or [uc["No"] for uc in grounded] != ["N3"]


def test_d180a_must_keep_a_known_metric_view_is_never_a_use_case_table_and_a_view_only_use_case_is_dropped(agent_ns):
    assert not _leaks(agent_ns, known_view=True)


def test_d180a_must_fail_a_view_the_run_does_not_know_as_a_metric_view_leaks_into_a_use_case_and_is_caught(agent_ns):
    assert _leaks(agent_ns, known_view=False)
