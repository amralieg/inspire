from strict_portfolio_fixtures import make_uc, new_instance


def cutter(ns):
    inst = new_instance(ns, user_business_domains=[], user_generation_instructions="")
    inst._user_use_case_count = lambda: None
    inst._log_funnel_stage = lambda *a, **k: None
    return inst


def test_tied_scores_above_100_are_still_cut_to_the_keep_share(agent_ns):
    ucs = [make_uc(i, **{"Inspire Score": 7.0}) for i in range(150)]
    kept = cutter(agent_ns)._strict_score_cut(ucs)
    assert len(kept) == 113
    assert all(uc.get("selection_removed") == "strict_score" for uc in ucs if uc not in kept)


def test_tied_cut_keeps_higher_scores_and_user_named(agent_ns):
    ucs = [make_uc(i, **{"Inspire Score": 9.0 if i < 20 else 7.0}) for i in range(150)]
    ucs[149]["user_request"] = True
    kept = cutter(agent_ns)._strict_score_cut(ucs)
    assert all(uc in kept for uc in ucs[:20])
    assert ucs[149] in kept
    assert len(kept) == 113


def test_at_80_nothing_is_cut(agent_ns):
    ucs = [make_uc(i, **{"Inspire Score": 7.0}) for i in range(80)]
    assert len(cutter(agent_ns)._strict_score_cut(ucs)) == 80
