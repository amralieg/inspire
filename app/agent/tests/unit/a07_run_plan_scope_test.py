"""A07 G2 part B (REQ-587, T-587-A-02 checks 4-7, REQ-589): a valid run plan fixes the run's scope.

4. 0 table-classifier calls and 0 domain-proposal / clustering calls; the plan's domain and subdomains are the run's names verbatim.
5. Tables in scope = core + context only; a context table may ride in Tables Involved but is never a use case's Primary Table.
6. Plan links seed the FK graph with their source kept; a removed pair is never in the graph (declared or name-inferred).
7. Each planned table has exactly one disposition in the coverage ledger.
Driven through the offline harness v120_run_offline_smoke_test._build. Neutral fixtures only.
"""
import os
import re
import sys
import threading
from collections import defaultdict

import pytest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from a07_run_plan_test import _obj, _row, _good_plan, PLAN_ID  # noqa: E402,F401
from v120_run_offline_smoke_test import _Loader, COLUMNS, quiet_root_logger  # noqa: E402,F401

CORE = ["cat.sch.orders", "cat.sch.items"]
CONTEXT = ["cat.sch.stores"]
SUBS = ["Order Flow", "Item Catalog"]
LINK = {"from": "cat.sch.orders.id", "to": "cat.sch.items.id", "source": "declared"}
REMOVED = {"from": "cat.sch.orders.amount", "to": "cat.sch.stores.amount", "source": "name"}
FORBIDDEN = ("DOMAIN_FINDER_PROMPT", "SUBDOMAIN_DETECTOR_PROMPT", "Assign_User_Domains")
EXTRA_COLUMNS = [("cat", "sch", "extra", c, "bigint", "") for c in ("id", "amount")]


def _plan(**over):
    base = dict(domain="Sales", core_tables=list(CORE), context_tables=list(CONTEXT), links=[LINK], removed_links=[REMOVED])
    base.update(over)
    return _good_plan(**base)


class _PlanLoader(_Loader):
    def __init__(self, columns):
        super().__init__(columns)
        self.plan_calls = []

    def set_plan_relationships(self, links, removed=()):
        self.plan_calls.append((list(links or []), list(removed or [])))


def _scoped(agent_ns, tmp_path, plan):
    """The harness run with the real domain clustering (the harness double removed), a recording LLM, and one table outside the plan."""
    obj = _obj(agent_ns, tmp_path, _row(plan))
    obj.__dict__.pop("_cluster_domains_and_subdomains")
    obj.data_loader = _PlanLoader(list(COLUMNS) + EXTRA_COLUMNS)
    seen = {"classifier": 0, "queries": [], "subjects": []}
    classifier = obj._filter_business_tables

    def counting_classifier(*a, **kw):
        seen["classifier"] += 1
        return classifier(*a, **kw)

    obj._filter_business_tables = counting_classifier

    def query(prompt="", prompt_name="", **kw):
        seen["queries"].append(prompt_name)
        if prompt_name == "Assign_Plan_Subdomains":
            ids = re.findall(r"AI\d+-UC\d+", prompt)
            return "use_case_id,subdomain\n" + "\n".join(f"{i},{SUBS[n % len(SUBS)]}" for n, i in enumerate(dict.fromkeys(ids)))
        raise AssertionError(f"unexpected LLM query {prompt_name}")

    obj.ai_agent._call_ai_query = query

    def generate(column_details, batch_id, **kw):
        table = column_details[0][2]
        seen["subjects"].append(table)
        if str(batch_id).startswith("P2_"):
            return []
        row = {"Quality": "Pending", "Priority": 0.0, "type": "AI", "Analytics Technique": "Forecasting", "Solution": "Model",
               "Business Value": "Value", "Beneficiary": "Ops", "Sponsor": "COO", "High Level Design": "Aggregate",
               "Business Domain": "", "Subdomain": "", "usecase": ""}
        return [dict(row, No=f"AI-{batch_id}-U1", Name=f"Forecast {table} demand", Statement=f"{table} statement",
                     **{"Tables Involved": f"cat.sch.{table}, cat.sch.stores"}),
                dict(row, No=f"AI-{batch_id}-U2", Name=f"Review store mix for {table}", Statement=f"{table} stores",
                     **{"Tables Involved": "cat.sch.stores"})]

    obj._process_batch_with_retry = generate
    obj._phaseQ_run_integrity_gates = lambda ucs, schema: ucs
    obj.seen = seen
    return obj


def _final(obj):
    return obj.recorded["tracking"][-1]


def _llm_names(obj):
    return [c[0] for c in obj.ai_agent.calls] + list(obj.seen["queries"])


def test_valid_plan_makes_no_classifier_or_domain_proposal_calls(agent_ns, tmp_path, quiet_root_logger):
    """Check 4: no table classifier, no domain proposal or clustering; the domain is the plan's, verbatim."""
    obj = _scoped(agent_ns, tmp_path, _plan())
    obj.run()
    assert obj.seen["classifier"] == 0
    names = _llm_names(obj)
    assert not [n for n in names if n in FORBIDDEN or "classif" in str(n).lower()], names
    final = _final(obj)
    assert final and {u["Business Domain"] for u in final} == {"Sales"}


def test_valid_plan_subdomains_are_the_plans_verbatim(agent_ns, tmp_path, quiet_root_logger):
    """Check 4: with plan subdomains every use case carries one of them, spelled as planned."""
    obj = _scoped(agent_ns, tmp_path, _plan(subdomains=list(SUBS)))
    obj.run()
    final = _final(obj)
    assert final and {u["Subdomain"] for u in final} <= set(SUBS)
    assert {u["Business Domain"] for u in final} == {"Sales"}
    assert not [n for n in _llm_names(obj) if n in FORBIDDEN]


def test_scope_is_core_plus_context_and_context_is_never_primary(agent_ns, tmp_path, quiet_root_logger):
    """Check 5."""
    obj = _scoped(agent_ns, tmp_path, _plan())
    obj.run()
    assert "extra" not in obj.seen["subjects"], "a table outside the plan reached generation"
    assert "stores" not in obj.seen["subjects"], "a context table is never a generation subject"
    assert set(obj.data_category_map) == set(CORE + CONTEXT)
    final = _final(obj)
    assert final
    assert all(u["Primary Table"].lower() != "cat.sch.stores" for u in final)
    assert any("cat.sch.stores" in u["Tables Involved"] for u in final), "a context table may still ride in Tables Involved"


def test_plan_links_seed_the_fk_graph_and_removed_links_never_enter(agent_ns, tmp_path, quiet_root_logger):
    """Check 6, agent side: the loader gets the plan's links (source kept) and removed links before any generation."""
    obj = _scoped(agent_ns, tmp_path, _plan())
    obj.run()
    assert obj.data_loader.plan_calls == [([LINK], [REMOVED])]


def _real_loader(agent_ns):
    loader = agent_ns["DataLoader"].__new__(agent_ns["DataLoader"])
    loader.logger = __import__("logging").getLogger("a07_scope")
    loader.foreign_key_graph = defaultdict(list)
    loader._metadata_lock = threading.RLock()
    loader._inferred_fk, loader._person_relations, loader._person_fk = {}, [], set()
    loader._removed_relations, loader._join_inferred_schemas = set(), set()
    loader._link_sources = {}
    return loader


def test_loader_keeps_link_source_and_drops_removed_pairs(agent_ns):
    """Check 6, loader side: declared/name/user sources survive; a removed pair is gone even when a declared or inferred join exists."""
    loader = _real_loader(agent_ns)
    declared_removed = ("cat", "sch", "orders", "amount", "cat", "sch", "stores", "amount")
    loader.foreign_key_graph[("cat", "sch", "orders")].append(declared_removed)
    links = [LINK, {"from": "cat.sch.items.id", "to": "cat.sch.stores.id", "source": "name"},
             {"from": "cat.sch.orders.id", "to": "cat.sch.stores.id", "source": "user"}]
    loader.set_plan_relationships(links, [REMOVED])
    graph = {rel for rels in loader.foreign_key_graph.values() for rel in rels}
    assert declared_removed not in graph
    for link in links:
        rel = tuple(link["from"].lower().split(".")[:3] + [link["from"].lower().split(".")[3]]
                    + link["to"].lower().split(".")[:3] + [link["to"].lower().split(".")[3]])
        assert rel in graph, link
        assert loader.link_source(rel) == link["source"]
    loader.merge_inferred_foreign_keys(list(COLUMNS))
    graph = {tuple(str(p).lower() for p in rel) for rels in loader.foreign_key_graph.values() for rel in rels}
    assert ("cat", "sch", "orders", "amount", "cat", "sch", "stores", "amount") not in graph


def test_each_planned_table_has_exactly_one_ledger_disposition(agent_ns, tmp_path, quiet_root_logger):
    """Check 7."""
    obj = _scoped(agent_ns, tmp_path, _plan())
    obj.run()
    rows = [r for r in (obj.coverage_ledger or {}).get("rows", []) if r["type"] == "table"]
    items = [r["item"] for r in rows]
    assert sorted(items) == sorted(f"table:{t}" for t in CORE + CONTEXT), items
    assert all(r["disposition"] for r in rows)


def test_without_a_plan_the_classifier_still_runs(agent_ns, tmp_path, quiet_root_logger):
    """Must-keep."""
    obj = _obj(agent_ns, tmp_path, [], with_line=False)
    calls = []
    inner = obj._filter_business_tables
    obj._filter_business_tables = lambda *a, **kw: (calls.append(1), inner(*a, **kw))[1]
    obj.run()
    assert calls == [1] and obj.run_plan is None
