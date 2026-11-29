"""A07 G3 (REQ-587, T-587-A-03): a user use case and a generated candidate go through the same stages, so a Match run and a Discover run
differ only in where the text came from.

Fail-first acceptance tests; the builder never edits them. Contract added to inspire_lib.py:
- INSPIRE_RUN_TYPE_DISCOVER == "Discover Run", INSPIRE_RUN_TYPE_MATCH == "Match Run": the only two literals, defined once.
- INSPIRE_CANDIDATE_STAGES: the ordered method names every candidate passes through (grounding, measurement, scoring, value, selection).
- inspire_candidate(text, source, ref="", tables=(), domain="") -> dict: the one extraction step; source is "generated" or "user".
- inspire_run_type_facts(run_type, use_cases) -> dict with "run_type".
- DatabricksInspire._run_candidate_stages(use_cases, schema, context, run_type) -> list (the Discover side of the shared path).
- DatabricksInspire._match_run_user_use_cases(plan, columns, schema, context) -> list (the Match side: parsed run plan in, cards out).
"""
import logging
import os
import re

import pytest

LIB = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "agent", "inspire_lib.py")

TEXT = "Predict which customers will reduce their order amount next quarter"
TABLES = ["main.sales.orders", "main.sales.customers"]
COLUMNS = [("main", "sales", "orders", "order_id", "bigint", ""), ("main", "sales", "orders", "amount", "double", "order amount"),
           ("main", "sales", "orders", "customer_id", "bigint", ""), ("main", "sales", "customers", "customer_id", "bigint", ""),
           ("main", "sales", "customers", "region", "string", ""), ("main", "sales", "customers", "segment", "string", "")]


def plan_with(*items, domain="Sales"):
    return {"plan_version": 1, "plan_id": "p1", "session_id": "5150", "run_type": "Match", "domain": domain,
            "core_tables": ["main.sales.orders", "main.sales.customers"], "context_tables": [],
            "user_use_cases": list(items), "planned_at": "2026-11-29T10:00:00Z"}


class Spy:
    """Replaces the stage methods on one instance; records the call order. Each stage marks the use cases it saw, so a field that
    differs between the two paths could only come from the source text."""

    def __init__(self, ns, inst, drop_user=False, rename_user=False):
        self.calls = []
        self.seen = []
        self.ns = ns
        for name in ns["INSPIRE_CANDIDATE_STAGES"]:
            setattr(inst, name, self._stage(name, drop_user, rename_user))

    def _stage(self, name, drop_user, rename_user):
        def run(*args, **kwargs):
            use_cases = kwargs.get("use_cases", args[0] if args else [])
            self.calls.append(name)
            self.seen.append([uc.get("Name") for uc in use_cases])
            out = [uc for uc in use_cases if not (drop_user and name.endswith("_select_scored_use_cases") and uc.get("source") == "user")]
            for uc in out:
                uc.setdefault("stages", []).append(name)
                if rename_user and name.endswith("_apply_value_selection") and uc.get("source") == "user":
                    uc["Name"] = "A different generated name"
            if name == "_measure_scheduled":
                return out, []
            if name == "_select_scored_use_cases":
                return out, []
            return out
        return run


def make_inst(ns):
    cls = ns["DatabricksInspire"]
    inst = cls.__new__(cls)
    inst.logger = logging.getLogger("a07_match_parity")
    inst.session_id = 5150
    return inst


def run_both(ns, tables=TABLES, **spy_args):
    generated_inst, user_inst = make_inst(ns), make_inst(ns)
    generated_spy, user_spy = Spy(ns, generated_inst, **spy_args), Spy(ns, user_inst, **spy_args)
    generated = generated_inst._run_candidate_stages(
        [ns["inspire_candidate"](TEXT, "generated", ref="r1", tables=tables, domain="Sales")], [], {}, ns["INSPIRE_RUN_TYPE_DISCOVER"])
    user = user_inst._match_run_user_use_cases(plan_with({"ref": "r1", "text": TEXT, "tables": list(tables)}), COLUMNS, [], {})
    return generated, user, generated_spy, user_spy


# 1. same stages for a generated candidate and a user use case
def test_both_paths_call_the_same_stages_in_the_same_order(agent_ns):
    _g, _u, generated_spy, user_spy = run_both(agent_ns)
    stages = list(agent_ns["INSPIRE_CANDIDATE_STAGES"])
    for needed in ("_measure_scheduled", "_score_combined_value_and_quality", "_apply_value_estimates", "_apply_value_selection",
                   "_select_scored_use_cases", "_phaseQ_run_integrity_gates"):
        assert needed in stages
    assert generated_spy.calls == stages
    assert user_spy.calls == stages


def test_every_stage_is_a_real_method_of_the_agent(agent_ns):
    cls = agent_ns["DatabricksInspire"]
    for name in agent_ns["INSPIRE_CANDIDATE_STAGES"]:
        assert callable(getattr(cls, name)), name


def test_the_match_entry_goes_through_the_shared_stage_method():
    with open(LIB, encoding="utf-8") as handle:
        source = handle.read()
    body = source.split("def _match_run_user_use_cases", 1)[1].split("\n    def ", 1)[0]
    assert "self._run_candidate_stages(" in body


# 2. identical downstream fields
def test_downstream_fields_differ_only_in_source_and_run_type(agent_ns):
    generated, user, _gs, _us = run_both(agent_ns)
    assert len(generated) == len(user) == 1
    g, u = generated[0], user[0]
    assert (g["source"], u["source"]) == ("generated", "user")
    assert (g["run_type"], u["run_type"]) == ("Discover Run", "Match Run")
    strip = lambda uc: {k: v for k, v in uc.items() if k not in ("source", "run_type")}  # noqa: E731
    assert strip(g) == strip(u)
    assert g["stages"] == list(agent_ns["INSPIRE_CANDIDATE_STAGES"])


# 3. one run type constant, used everywhere
def test_run_type_labels_are_exact_and_defined_once(agent_ns):
    assert agent_ns["INSPIRE_RUN_TYPE_DISCOVER"] == "Discover Run"
    assert agent_ns["INSPIRE_RUN_TYPE_MATCH"] == "Match Run"
    with open(LIB, encoding="utf-8") as handle:
        source = handle.read()
    for label in ("Discover Run", "Match Run"):
        assert len(re.findall(re.escape(label), source)) == 1, f"{label!r} must appear once in inspire_lib.py (the constant)"


def test_run_facts_and_every_card_carry_the_run_type(agent_ns):
    generated, user, _gs, _us = run_both(agent_ns)
    facts = agent_ns["inspire_run_type_facts"](agent_ns["INSPIRE_RUN_TYPE_MATCH"], user)
    assert facts["run_type"] == "Match Run"
    assert all(uc["run_type"] == "Match Run" for uc in user)
    assert all(uc["run_type"] == "Discover Run" for uc in generated)
    with pytest.raises(ValueError):
        agent_ns["inspire_run_type_facts"]("Match", user)


# 4. a user use case is never renamed or dropped
def test_dedup_or_selection_never_drops_a_user_use_case(agent_ns):
    _g, user, _gs, _us = run_both(agent_ns, drop_user=True)
    assert len(user) == 1
    assert user[0]["Name"] == agent_ns["inspire_candidate"](TEXT, "user")["Name"]
    assert user[0].get("selection_mark"), "a user use case that selection drops is marked, not removed"


def test_a_generated_candidate_dropped_by_selection_stays_dropped(agent_ns):
    inst = make_inst(agent_ns)
    Spy(agent_ns, inst)
    inst._select_scored_use_cases = lambda ucs, schema, ctx: ([], [])
    out = inst._run_candidate_stages([agent_ns["inspire_candidate"](TEXT, "generated", tables=TABLES)], [], {}, "Discover Run")
    assert out == []


def test_a_user_use_case_keeps_its_name_through_every_stage(agent_ns):
    _g, user, _gs, _us = run_both(agent_ns, rename_user=True)
    assert user[0]["Name"] == agent_ns["inspire_candidate"](TEXT, "user")["Name"]
