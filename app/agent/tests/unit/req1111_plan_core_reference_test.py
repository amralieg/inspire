"""REQ-1111 (Discover empty on the walk fixture): a run plan's core tables are the run's subjects, whatever shape the rules see.

The walk fixture's Customer plan had one core table, a narrow customers table (id, name, tier, region). The deterministic rules
labelled it REFERENCE, so the validator rejected every generated use case as "Reference-only" on all 3 attempts, Pass 1 kept 0,
Pass 2 was skipped and the run ended NoUseCasesError. A core table is the user's pick (user input wins): it is never REFERENCE.
Context tables stay REFERENCE (join context only). Neutral fixtures only.
"""
import logging
import types

CORE = "cat.sch.customers"
CONTEXT = "cat.sch.region_codes"
FACT = "cat.sch.orders"
# Reference-shaped by the rules: a label column, no event time, no money, no foreign keys, at most 6 columns.
NARROW = [("cat", "sch", "customers", c, "string", "") for c in ("customer_id", "name", "plan_tier", "region")]
CODES = [("cat", "sch", "region_codes", c, "string", "") for c in ("code", "label")]
ORDERS = [("cat", "sch", "orders", c, t, "") for c, t in (("order_id", "bigint"), ("customer_id", "string"),
                                                           ("order_date", "timestamp"), ("amount", "decimal(10,2)"))]


def _obj(ns, core, context=()):
    cls = ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.logger = logging.getLogger("req1111")
    obj.run_plan = {"core_tables": list(core), "context_tables": list(context)}
    obj.data_loader = types.SimpleNamespace(foreign_key_graph={}, _inferred_fk={})
    obj.table_domains = {}
    return obj


def _use_case(tables):
    return {"No": "1", "Name": "Segment Customers by Plan and Region", "Tables Involved": tables}


def test_lone_reference_shaped_core_table_is_a_subject(agent_ns):
    """Must-fail on the old code: the core table came back REFERENCE and the validator rejected its use case."""
    obj = _obj(agent_ns, [CORE])
    assert obj._rules_table_category(CORE, obj._kind_metadata_from_details(NARROW)[0][CORE], {}) == "REFERENCE", \
        "fixture must be reference-shaped by the rules, else this test proves nothing"
    business_details, _, business, _, _, categories, master, transactional, reference = obj._plan_scope(NARROW)
    assert CORE in business and categories[CORE] != "REFERENCE" and CORE not in reference
    assert CORE in master | transactional and {d[2] for d in business_details} == {"customers"}
    obj.data_category_map = categories
    _, rejected, valid = obj._validate_use_case_tables([_use_case(CORE)], NARROW, "[t]")
    assert [uc["No"] for uc in valid] == ["1"] and rejected == []
    assert [uc["No"] for uc in obj._keep_reference_out_of_subject(valid)] == ["1"]


def test_context_table_stays_reference_and_fact_core_keeps_its_rule(agent_ns):
    """Must-keep: a context table is join context only (REFERENCE, never a subject); a fact-shaped core table stays TRANSACTIONAL."""
    obj = _obj(agent_ns, [CORE, FACT], [CONTEXT])
    details = NARROW + ORDERS + CODES
    _, _, business, _, _, categories, _, transactional, reference = obj._plan_scope(details)
    assert categories[CONTEXT] == "REFERENCE" and CONTEXT in reference and CONTEXT not in business
    assert categories[FACT] == "TRANSACTIONAL" and FACT in transactional
    assert categories[CORE] != "REFERENCE"
    obj.data_category_map = categories
    obj._reference_details_last = [d for d in details if d[2] == "region_codes"]
    _, rejected, valid = obj._validate_use_case_tables([_use_case(CONTEXT)], details, "[t]")
    assert valid == [] and len(rejected) == 1 and rejected[0]["hallucination_reason"].startswith("Reference-only")
