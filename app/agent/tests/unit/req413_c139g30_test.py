"""REQ-413 (c139g30): no business table is silently dropped. A business table no use case names, and a table whose signal column no
use case names, are each retried by the real coverage gate. The must-fail case plants a regression inside the real gate (unused tables
mislabelled TECHNICAL) and the same check must report the dropped tables."""
from req413_table_coverage_test import (  # noqa: F401
    BAKE_MASTERS, BAKE_TX, _bakehouse, _fqtn, _gate_obj, _uc,
)


def _dropped(business, retried):
    """Business tables no retry batch reached."""
    reached = set().union(*retried) if retried else set()
    return sorted(business - reached)


def _setup():
    tables = BAKE_TX | BAKE_MASTERS
    categories = {_fqtn("bakehouse", t): ("TRANSACTIONAL" if t in BAKE_TX else "MASTER") for t in tables}
    scores = {f: 1.0 for f in categories}
    # use cases cite only the three transactional tables; masters are unused
    ucs = [_uc([_fqtn("bakehouse", t) for t in BAKE_TX], text="Total totalPrice by franchiseID.")]
    return categories, scores, ucs


def test_req413_unused_business_tables_are_retried_not_dropped(agent_ns):
    categories, scores, ucs = _setup()
    retried = []
    obj = _gate_obj(agent_ns, categories, scores, retried)
    obj._retry_missing_table_coverage(ucs, _bakehouse(), include_business_catchall=True)
    unused = {_fqtn("bakehouse", t) for t in BAKE_MASTERS}
    assert _dropped(unused, retried) == [], "every unused business table must reach a retry batch"


# The three statements of the real gate that add a table to the retry set beyond the first-pass miss list. Each anchor must occur
# exactly once in the real source, so the planted mutation cannot silently miss.
_WEAKEN = [
    ("missing_tables = {t for t in all_tables if _table_key(t) not in tables_with_use_cases}", "missing_tables = set()"),
    ("missing_tables = missing_tables.union(unused_business_tables)", "pass"),
    ("missing_tables |= {t for t in self._signal_column_gap_tables(use_cases, all_columns) if t in all_tables}", "pass"),
]


def _weakened_namespace(tmp_path):
    """Real notebook copied to a temp dir with the REQ-413 gate weakened, exec'd into a fresh namespace. Nothing under src changes."""
    import json
    import _agentload as shim
    nb = json.load(open(shim.agent_notebook_path()))
    cell = nb["cells"][shim.IMPL_CELL_INDEX]
    text = "".join(cell["source"])
    gate = text[text.index("def _retry_missing_table_coverage"):]
    for old, new in _WEAKEN:
        assert gate.count(old) == 1, "mutation anchor not found exactly once: " + old
        text = text.replace(old, new)
    cell["source"] = text.splitlines(keepends=True)
    path = tmp_path / "weakened_agent.ipynb"
    path.write_text(json.dumps(nb))
    return shim.fresh_agent_namespace(str(path))


def test_req413_planted_gate_that_drops_the_catchall_is_caught(tmp_path):
    # Must-fail: the real gate code, run from a temp copy with the catch-all and signal-column additions removed, silently drops
    # the unused business tables. The same check as the must-keep names them.
    ns = _weakened_namespace(tmp_path)
    categories, scores, ucs = _setup()
    retried = []
    obj = _gate_obj(ns, categories, scores, retried)
    obj._retry_missing_table_coverage(ucs, _bakehouse(), include_business_catchall=True)
    unused = {_fqtn("bakehouse", t) for t in BAKE_MASTERS}
    assert _dropped(unused, retried) == sorted(unused), "the weakened gate must silently drop every unused business table"
