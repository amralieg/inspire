"""REQ-1549 (D-C122-7, c124f1 review fixes): user input wins in every filter at every size, before any pinning ran, and the asked
count wins over the strict unmeasurable drop."""
from strict_portfolio_fixtures import make_uc
from test_req1549_strict_filters import goal, inst
from test_req1548_strict_scoring_c124 import ASKED_150


def test_a_user_requested_card_survives_a_no_verdict_at_80_and_150(agent_ns):
    for n in (80, 150):
        i = inst(agent_ns)
        i.user_generation_instructions = "grow weekly sales"
        from test_req1549_strict_filters import Judge, agent_ns_fix
        i.ai_agent, i.feedback_rejected = Judge("NO"), {}
        agent_ns_fix(agent_ns)
        ucs = [make_uc(k) for k in range(n)]
        ucs[3]["user_request"] = "R1"  # serves an explicit ask; user_named is only set later by the pin step
        kept = i._filter_use_cases_by_goal_alignment(ucs)
        assert [uc["No"] for uc in kept] == ["UC003"], n


def test_unmeasurable_drop_keeps_the_asked_count(agent_ns):
    i = inst(agent_ns)
    i._user_use_case_count = lambda: ASKED_150
    ucs = [make_uc(k, KPIs=[{"name": "m", "computable": False, "unmeasurable_reason": "the column is empty"}]) for k in range(150)]
    assert len(i._drop_unmeasurable_use_cases(ucs)) == 150
