from strict_portfolio_fixtures import portfolio
from test_req1547_strict_dedupe import Reviewer, run


def test_150_with_40_twins_merge_all_40_with_the_review_switched_off(agent_ns):
    agent_ns["TECHNICAL_CONTEXT"]["runtime"]["discover_review_dedup"] = False
    try:
        ucs = portfolio(150, dupes=40)
        kept = run(agent_ns, ucs, Reviewer("keep_all"))
    finally:
        agent_ns["TECHNICAL_CONTEXT"]["runtime"].pop("discover_review_dedup", None)
    names = {uc["No"] for uc in kept}
    assert len(kept) == 110
    assert all(ucs[i]["No"] in names for i in range(40, 110))
    assert all(len({ucs[k]["No"], ucs[110 + k]["No"]} & names) == 1 for k in range(40))


def test_80_with_the_review_switched_off_is_unchanged(agent_ns):
    agent_ns["TECHNICAL_CONTEXT"]["runtime"]["discover_review_dedup"] = False
    try:
        kept = run(agent_ns, portfolio(80, dupes=20), Reviewer("keep_all"))
    finally:
        agent_ns["TECHNICAL_CONTEXT"]["runtime"].pop("discover_review_dedup", None)
    assert len(kept) == 80
