"""D-CAP-4B (Amr 4B): no per-table share cap. A master joined to many transactional tables stays context of every join group,
and every transactional table stays primary; nothing trims a table because it is popular.

The must-fail case runs the same check against a planted stub planner that caps a table's share; the must-keep case runs the real planner."""
import logging

from req413_table_coverage_test import _details, _fqtn, _obj, _split

FACTS = {f"fact_{i}": ["customer_id", f"amount_{i}", "event_date"] for i in range(8)}
MASTER = {"customers": ["customer_id", "customer_name", "region"]}


def _scope():
    tables = {**FACTS, **MASTER}
    details = _details("samples", "capless", tables)
    tx, masters = _split(details, set(FACTS), "capless")
    return tx, masters, details


def share_cap_violations(plan):
    """Violations of 'no per-table share cap' in a join-group plan."""
    found = []
    primaries = sorted(p for g in plan["groups"] for p in g["primaries"])
    expected = sorted(_fqtn("capless", t) for t in FACTS)
    if primaries != expected:
        found.append(f"primaries trimmed: {len(primaries)} of {len(expected)}")
    master = _fqtn("capless", "customers")
    if any(master not in g["context"] for g in plan["groups"]) or not plan["groups"]:
        found.append("the shared master dropped from a group")
    return found


def _capped_stub_plan(real_plan, share=0.5):
    """Planted: a planner that lets one table be context for at most `share` of the groups and drops the rest of the primaries."""
    keep = int(len(real_plan["groups"][0]["primaries"]) * share)
    group = dict(real_plan["groups"][0], primaries=real_plan["groups"][0]["primaries"][:keep], context=[])
    return {"groups": [group], "unattached": []}


def test_planted_per_table_share_cap_is_caught(agent_ns):
    tx, masters, details = _scope()
    real = _obj(agent_ns)._join_group_plan(tx, masters, details)
    assert len(share_cap_violations(_capped_stub_plan(real))) == 2


def test_real_planner_keeps_every_table_with_no_share_cap(agent_ns):
    tx, masters, details = _scope()
    plan = _obj(agent_ns)._join_group_plan(tx, masters, details)
    assert share_cap_violations(plan) == [], plan
