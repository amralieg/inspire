from req413_table_coverage_test import (  # noqa: F401
    BAKE_MASTERS, BAKE_TX, _bakehouse, _fqtn, _gate_obj, _uc,
)

CAP = 0.4


def _setup():
    tables = BAKE_TX | BAKE_MASTERS
    categories = {_fqtn("bakehouse", t): ("TRANSACTIONAL" if t in BAKE_TX else "MASTER") for t in tables}
    scores = {f: 1.0 for f in categories}
    hot = sorted(BAKE_TX)[0]
    ucs = [_uc([_fqtn("bakehouse", hot)], text=f"Total totalPrice cut {i}.") for i in range(20)]
    return categories, scores, ucs, _fqtn("bakehouse", hot)


def _hot_share(ucs, hot):
    return sum(1 for u in ucs if hot in str(u)) / max(len(ucs), 1)


def _run(agent_ns, gate):
    categories, scores, ucs, hot = _setup()
    before = list(ucs)
    obj = _gate_obj(agent_ns, categories, scores, [])
    gate(obj, ucs)
    return before, ucs, hot


def test_dcap4b_the_real_gate_never_caps_a_dominant_table(agent_ns):
    def real(obj, ucs):
        obj._retry_missing_table_coverage(ucs, _bakehouse(), include_business_catchall=True)

    before, after, hot = _run(agent_ns, real)
    assert after == before and len(after) == 20
    assert _hot_share(after, hot) == 1.0


def test_dcap4b_planted_share_cap_is_caught(agent_ns):
    def capped(obj, ucs):
        obj._retry_missing_table_coverage(ucs, _bakehouse(), include_business_catchall=True)
        del ucs[int(len(ucs) * CAP):]

    before, after, hot = _run(agent_ns, capped)
    assert after != before and len(after) < 20
