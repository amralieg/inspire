"""A07 G4 (REQ-587, T-587-A-04): each user use case gets a domain and tables; the Match run re-checks them against its own metadata.

Fail-first acceptance tests; the builder never edits them. Contract added to inspire_lib.py:
- inspire_assign_user_use_cases(plan, columns) -> list of {"ref", "text", "domain", "tables", "dropped_tables", "status"}; plan is the
  parsed run plan, columns the scan tuples (catalog, schema, table, column, kind, comment). status is "assigned" or "no supporting data".
- DatabricksInspire._match_run_user_use_cases(plan, columns, schema, context) -> cards, an unsupported one kept with that status.
"""
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from a07_match_parity_test import COLUMNS, Spy, make_inst, plan_with  # noqa: E402

GIVEN = {"ref": "u1", "text": "Track order amount trends", "tables": ["main.sales.orders"]}
LOOSE = {"ref": "u2", "text": "Compare customer segment by region"}
NONE = {"ref": "u3", "text": "Forecast satellite orbit telemetry drift"}


def assign(ns, *items):
    return {a["ref"]: a for a in ns["inspire_assign_user_use_cases"](plan_with(*items), COLUMNS)}


# 5. domain and tables
def test_plan_tables_are_kept_and_the_domain_is_the_plans(agent_ns):
    got = assign(agent_ns, GIVEN)["u1"]
    assert got["tables"] == ["main.sales.orders"]
    assert got["domain"] == "Sales"
    assert got["status"] == "assigned"


def test_without_plan_tables_the_best_supported_tables_are_picked(agent_ns):
    got = assign(agent_ns, LOOSE)["u2"]
    assert got["tables"][0] == "main.sales.customers"
    assert "main.sales.orders" not in got["tables"]
    assert got["domain"] == "Sales"


# 6. re-check against the Match run's own tables
def test_a_planned_table_missing_from_the_metadata_is_dropped_and_reported(agent_ns):
    got = assign(agent_ns, {"ref": "u1", "text": "Track order amount trends", "tables": ["main.sales.orders", "main.sales.ghost"]})["u1"]
    assert got["tables"] == ["main.sales.orders"]
    assert got["dropped_tables"] == ["main.sales.ghost"]


def test_a_planned_table_with_no_supporting_column_is_replaced_by_a_supported_one(agent_ns):
    got = assign(agent_ns, {"ref": "u1", "text": "Compare customer segment by region", "tables": ["main.sales.orders"]})["u1"]
    assert got["tables"][0] == "main.sales.customers"
    assert got["dropped_tables"] == ["main.sales.orders"]


# 7. no supporting data
def test_no_supporting_columns_means_no_tables_and_that_status(agent_ns):
    got = assign(agent_ns, NONE)["u3"]
    assert got["status"] == "no supporting data"
    assert got["tables"] == []


def test_a_planned_table_never_rescues_an_unsupported_use_case(agent_ns):
    got = assign(agent_ns, dict(NONE, tables=["main.sales.orders"]))["u3"]
    assert got["status"] == "no supporting data" and got["tables"] == []


def test_the_unsupported_use_case_stays_on_the_card_list_and_skips_the_stages(agent_ns):
    inst = make_inst(agent_ns)
    spy = Spy(agent_ns, inst)
    cards = inst._match_run_user_use_cases(plan_with(GIVEN, NONE), COLUMNS, [], {})
    by_ref = {c["ref"]: c for c in cards}
    assert set(by_ref) == {"u1", "u3"}
    assert by_ref["u3"]["status"] == "no supporting data"
    assert by_ref["u3"]["Tables Involved"] == ""
    assert by_ref["u3"]["run_type"] == "Match Run" and by_ref["u3"]["source"] == "user"
    assert all(by_ref["u3"]["Name"] not in seen for seen in spy.seen)


# 8. must-keep: a fully supported use case is assigned and matched as today
def test_a_fully_supported_use_case_goes_through_the_stages_assigned(agent_ns):
    inst = make_inst(agent_ns)
    spy = Spy(agent_ns, inst)
    cards = inst._match_run_user_use_cases(plan_with(GIVEN), COLUMNS, [], {})
    assert [c["status"] for c in cards] == ["assigned"]
    assert cards[0]["Tables Involved"] == "main.sales.orders"
    assert cards[0]["Business Domain"] == "Sales"
    assert spy.calls == list(agent_ns["INSPIRE_CANDIDATE_STAGES"])


def test_the_existing_match_phase_one_is_untouched(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    for name in ("_run_match_phase_one", "_run_match_accept", "_match_normal_steps"):
        assert callable(getattr(cls, name))


# F4 (review of 1102a6ea9): the support rule stems words on table, column and comment names
def test_the_original_text_is_supported_by_both_planned_tables(agent_ns):
    from a07_match_parity_test import TABLES, TEXT
    got = assign(agent_ns, {"ref": "r1", "text": TEXT, "tables": list(TABLES)})["r1"]
    assert got["status"] == "assigned"
    assert got["tables"] == TABLES, "customers~customer and order amount~order_amount support both planned tables"
    assert got["dropped_tables"] == []


def test_must_fail_text_with_no_word_tied_to_any_planned_table_has_no_supporting_data(agent_ns):
    from a07_match_parity_test import TABLES
    got = assign(agent_ns, {"ref": "r9", "text": "Forecast satellite orbit telemetry drift next quarter", "tables": list(TABLES)})["r9"]
    assert got["status"] == "no supporting data"
    assert got["tables"] == []
