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


def test_req413_planted_gate_that_drops_the_catchall_is_caught(agent_ns):
    categories, scores, ucs = _setup()
    retried = []
    obj = _gate_obj(agent_ns, categories, scores, retried)
    # Planted regression read by the real gate: the unused business tables come back labelled TECHNICAL (a mislabelling bug), so the real
    # gate's technical filter drops them and nothing retries them. The same check must name them.
    obj.data_category_map = {f: ("TECHNICAL" if f.split(".")[-1] in BAKE_MASTERS else c) for f, c in categories.items()}
    obj.business_scores = {}  # and the catch-all sees no business score for them
    obj._signal_column_gap_tables = lambda *a, **k: set()  # the signal-column pass would re-add them; this case isolates the filter
    obj._retry_missing_table_coverage(ucs, _bakehouse(), include_business_catchall=True)
    unused = {_fqtn("bakehouse", t) for t in BAKE_MASTERS}
    assert _dropped(unused, retried) == sorted(unused), "the check must name the tables the real gate silently dropped"
