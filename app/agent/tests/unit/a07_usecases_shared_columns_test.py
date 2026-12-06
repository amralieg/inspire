"""A07 G7e (REQ-587 D587-2, T-587-UI-10 data side; REQ-589): __inspire_usecases carries the two columns the App passes through.

  merged_into STRING   the id of the card a run-2 duplicate was merged into (NULL on a surviving card)
  cross_domain BOOLEAN TRUE on a card that is part of a cross-domain combination, FALSE on every other row (never NULL)
Fail-first acceptance tests; the builder never edits them.
"""
import contextlib
import threading

import pytest

from v120_artifacts_support import CapturingLogger, FakeSpark, make_inspire, make_uc

SESSION = 4242
TABLE = "`main`.`inspire`.`__inspire_usecases`"


@pytest.fixture
def functions_stub(monkeypatch):
    import sys
    monkeypatch.setattr(sys.modules["pyspark.sql.functions"], "current_timestamp", lambda: "now", raising=False)


def _names(ns):
    return [f.name for f in ns["DatabricksInspire"]._get_tracking_full_schema().fields]


def _describe(columns):
    def responder(statement):
        if statement.upper().startswith("DESCRIBE TABLE"):
            return [{"col_name": c} for c in columns]
        return []
    return responder


def _run(ns, backend, plan_id, spark):
    obj = make_inspire(ns, spark=spark, inspire_database="main.inspire", session_id=SESSION,
                       _tracking_table_name="main.inspire.__inspire_usecases", _tracking_table_created=True)
    obj._tracking_lock = threading.Lock()
    obj._build_code_structure_mandate = lambda spec: "mandate"
    obj.atomic_writer = type("W", (), {"run_plan": {"plan_id": plan_id, "session_id": str(SESSION)}, "enabled": False,
                                       "inspire_database": "", "spark": None})()
    obj._g7_scan_store = ns["InspireSessionScan"](backend, SESSION, lambda line: None)
    obj._pipeline_step = lambda *a, **kw: contextlib.nullcontext()
    return obj


def _uc(no, statement, domain="Alpha", tables="c.s.a, c.s.b", kpi="Churn Rate"):
    uc = make_uc(no, domain, Name=statement, Statement=statement)
    uc["Tables Involved"], uc["KPI"] = tables, kpi
    return uc


def _written(ns, spark):
    """The rows the stage tables received, as column->value dicts, in write order."""
    names = _names(ns)
    return [dict(zip(names, row)) for w in spark.writes if "_stage_" in w["table"] for row in w["rows"]]


def test_a_fresh_table_declares_both_columns(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    spark = FakeSpark(responder=_describe(["session_id", "id"] + [c for c, _ in cls._TRACKING_MIGRATION_COLUMNS]))
    obj = _run(agent_ns, agent_ns["InspireScanMemoryBackend"](), "plan-A", spark)
    obj._tracking_table_created = False
    obj._create_tracking_table()
    create = next(s for s in spark.statements if s.upper().startswith("CREATE TABLE"))
    assert "merged_into STRING" in create and "cross_domain BOOLEAN" in create
    assert {"merged_into", "cross_domain"} <= set(_names(agent_ns))


def test_a_legacy_table_gains_both_columns_and_nothing_else_changes(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    legacy = ["session_id", "id"] + [c for c, _ in cls._TRACKING_MIGRATION_COLUMNS if c not in ("merged_into", "cross_domain")]
    spark = FakeSpark(responder=_describe(legacy))
    obj = _run(agent_ns, agent_ns["InspireScanMemoryBackend"](), "plan-A", spark)
    assert obj._migrate_tracking_table_schema() == ["merged_into", "cross_domain"]
    alters = [s for s in spark.statements if s.upper().startswith("ALTER TABLE")]
    assert alters == [f"ALTER TABLE {TABLE} ADD COLUMN merged_into STRING", f"ALTER TABLE {TABLE} ADD COLUMN cross_domain BOOLEAN"]
    assert not any("DROP" in s.upper() or "DELETE" in s.upper() for s in spark.statements)


def test_b_a_run_two_duplicate_row_names_the_surviving_card_and_adds_no_visible_card(agent_ns, functions_stub):
    backend = agent_ns["InspireScanMemoryBackend"]()
    cls = agent_ns["DatabricksInspire"]
    spark1, spark2 = FakeSpark(), FakeSpark()
    run1, run2 = _run(agent_ns, backend, "plan-A", spark1), _run(agent_ns, backend, "plan-B", spark2)
    first = cls._register_scan_ledger(run1, [_uc("UC-1", "Reduce churn by early outreach")])
    run1._tracking_replace_session(first)
    second = [_uc("UC-9", "reduce  churn by early outreach!"), _uc("UC-2", "Forecast weekly demand", tables="c.s.d", kpi="Demand")]
    kept = cls._register_scan_ledger(run2, second)
    assert [u["No"] for u in kept] == ["UC-2"]
    run2._tracking_replace_session(kept)
    table = {r["id"]: r for r in _written(agent_ns, spark1) + _written(agent_ns, spark2)}
    assert table["UC-9"]["merged_into"] == "UC-1"
    assert not table["UC-1"]["merged_into"] and not table["UC-2"]["merged_into"]
    visible = sorted(i for i, r in table.items() if not r["merged_into"])
    assert visible == ["UC-1", "UC-2"], "one card per distinct use case: the duplicate is a merged row, not a second visible card"


def test_c_cross_domain_rows_are_true_and_every_other_row_is_false(agent_ns, functions_stub):
    backend = agent_ns["InspireScanMemoryBackend"]()
    spark = FakeSpark()
    run = _run(agent_ns, backend, "plan-A", spark)
    store = run._g7_scan_store
    store.measure_table("c.s.hub", "fp", lambda: {"rows": 5})
    cards = [_uc("UC-1", "Alpha idea", "Alpha", "c.s.hub, c.s.x", "k1"), _uc("UC-2", "Beta idea", "Beta", "c.s.hub, c.s.y", "k2"),
             _uc("UC-3", "Gamma idea", "Alpha", "c.s.z", "k3")]
    kept = agent_ns["DatabricksInspire"]._register_scan_ledger(run, cards)
    run.table_domains = {"domains": [{"id": "Alpha", "home": ["c.s.x"]}, {"id": "Beta", "home": ["c.s.y"]}]}
    run.loss_pools, run.domain_choices = [], {}
    run._cross_domain_step(kept)  # RC5-587-02: the cross-domain step is its own call, not part of the ranking
    run._tracking_replace_session(kept)
    flags = {r["id"]: r["cross_domain"] for r in _written(agent_ns, spark)}
    assert flags == {"UC-1": True, "UC-2": True, "UC-3": False}
    assert all(isinstance(v, bool) for v in flags.values())


def test_d_a_planned_run_writes_its_merged_rows_under_its_own_ai_number(agent_ns, functions_stub):
    """RC6-GEN-01: the replaceWhere of a planned run holds only ids of its AI number, so a merged row keeps no batch id."""
    backend = agent_ns["InspireScanMemoryBackend"]()
    cls = agent_ns["DatabricksInspire"]
    spark = FakeSpark()
    run1, run2 = _run(agent_ns, backend, "plan-A", FakeSpark()), _run(agent_ns, backend, "plan-B", spark)
    run2.run_plan = {"plan_id": "plan-B", "session_id": str(SESSION), "order": 2}
    run2.atomic_writer.claim_run_seq = lambda: 2  # REQ-811: the run-seq claim, fixed
    run1._tracking_replace_session(cls._register_scan_ledger(run1, [_uc("AI-P1_1-U1", "Reduce churn by early outreach")]))
    batch = [_uc("AI-P1_2-U8", "reduce  churn by early outreach!"), _uc("AI-P1_2-U2", "Forecast weekly demand", tables="c.s.d", kpi="Demand")]
    kept = cls._register_scan_ledger(run2, batch)
    assert [u["No"] for u in kept] == ["AI-P1_2-U2"]
    kept = run2._number_by_domain(kept)
    run2._tracking_replace_session(kept)
    table = {r["id"]: r for r in _written(agent_ns, spark)}
    assert len(table) == 2 and all(i.startswith("AI002UC") for i in table), sorted(table)
    assert sorted(i for i, r in table.items() if r["merged_into"]) == ["AI002UC002"]
