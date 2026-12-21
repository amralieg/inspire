"""REQ-1548 (D-C122-7): above 100 use cases the scoring step keeps a stricter cut (fewer, higher-scored use cases);
at 100 or fewer it is today's. A user-named or user-requested use case survives."""
from strict_portfolio_fixtures import make_uc, new_instance, no_step


def scored(total):
    return [make_uc(i, **{"Inspire Score": 3.0 + (i % 70) / 10.0 + i / 10000.0}) for i in range(total)]


def select(ns, ucs):
    inst = new_instance(ns, use_cases_quality="Very High Value", quality_filter_acceptable={"Very High Value"},
                        user_business_domains=[], user_generation_instructions="", feedback_rejected={})
    inst._is_ultra_high_mode = lambda: False
    inst._apply_best_of_best_selection = lambda selected, *a, **k: selected
    inst._apply_domain_coverage_picks = lambda selected, *a, **k: selected
    inst._check_data_signal = lambda selected, *a, **k: (selected, [])
    inst._enforce_user_use_case_count = lambda selected: selected
    inst._stamp_selection_basis = lambda selected: None
    inst._log_kind_coverage = lambda *a, **k: None
    inst._score_below_bar_use_cases = lambda *a, **k: []
    inst._keep_in_scope = lambda ucs: ucs
    inst._distinct_names = lambda ucs: ucs
    inst._record_quality_bar_outcome = lambda mode, kept: {"found": len(kept), "meets": len(kept)}
    inst._quality_bar_count_text = lambda *a, **k: ""
    inst._log_funnel_stage = lambda *a, **k: None
    return inst._select_scored_use_cases(ucs, [], {})


def test_80_keeps_everything_as_today(agent_ns):
    kept, rejected = select(agent_ns, scored(80))
    assert len(kept) == 80 and not rejected


def test_150_keeps_fewer_and_higher_scored(agent_ns):
    ucs = scored(150)
    kept, rejected = select(agent_ns, ucs)
    kept_scores = [uc["Inspire Score"] for uc in kept]
    drop_scores = [uc["Inspire Score"] for uc in rejected]
    assert 0 < len(kept) < 150 and rejected
    assert min(kept_scores) >= max(drop_scores), "every kept use case scores at least as high as every dropped one"
    assert sum(kept_scores) / len(kept) > sum(uc["Inspire Score"] for uc in ucs) / 150


def test_100_is_not_strict_and_101_is(agent_ns):
    assert len(select(agent_ns, scored(100))[0]) == 100
    assert len(select(agent_ns, scored(101))[0]) < 101


def test_user_named_and_requested_survive_the_strict_cut(agent_ns):
    ucs = scored(150)
    lowest = sorted(ucs, key=lambda uc: uc["Inspire Score"])[:2]
    lowest[0]["user_named"] = lowest[0]["Name"]
    lowest[1]["user_request"] = "R1"
    kept, _ = select(agent_ns, ucs)
    assert all(uc["No"] in {k["No"] for k in kept} for uc in lowest)
