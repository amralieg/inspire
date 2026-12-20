"""REQ-1548 (D-C122-7, c124f1 review fixes): the strict score cut never goes under the user's asked count, writes a funnel stage,
and the Ultra High elite path is cut too."""
from strict_portfolio_fixtures import make_uc, new_instance
from test_req1548_strict_scoring import scored

ASKED_150 = {"count": 150, "low": 150, "high": 150, "scope": "total", "mode": "exactly"}


def cutter(ns, count=None):
    inst = new_instance(ns, user_business_domains=[], user_generation_instructions="")
    inst._user_use_case_count = lambda: count
    stages = []
    inst._log_funnel_stage = lambda name, n_in, n_out, drops=None, **k: stages.append((name, n_in, n_out, drops))
    return inst, stages


def test_the_asked_count_wins_over_the_strict_cut(agent_ns):
    inst, _ = cutter(agent_ns, ASKED_150)
    assert len(inst._strict_score_cut(scored(150))) == 150
    inst, _ = cutter(agent_ns, {**ASKED_150, "count": 120, "low": 120, "high": 120})
    assert len(inst._strict_score_cut(scored(150))) == 120  # cut only down to what the user asked, lowest scores first


def test_no_asked_count_cuts_as_before(agent_ns):
    inst, _ = cutter(agent_ns, None)
    assert len(inst._strict_score_cut(scored(150))) < 150
    assert len(inst._strict_score_cut(scored(80))) == 80


def test_the_cut_writes_the_strict_score_funnel_stage(agent_ns):
    inst, stages = cutter(agent_ns)
    kept = inst._strict_score_cut(scored(150))
    assert stages == [("strict_score", 150, len(kept), {"strict_score": 150 - len(kept)})]


def test_ultra_high_elite_path_is_cut_above_100_and_unchanged_at_80(agent_ns):
    def elite(n):
        inst, _ = cutter(agent_ns)
        seen = {}
        inst.use_cases_quality = "Ultra High Value"
        inst.elite_near_miss = []
        inst._emit_pipeline_status = lambda *a, **k: None
        inst._build_elite_candidate_pool = lambda cands, rt: (seen.setdefault("pool", list(cands)), [])
        inst._elite_bob_prescreen = lambda pool, *a: pool
        inst._judge_elite_candidates = lambda survivors, *a: (survivors, survivors, [])
        inst._apply_elite_coverage = lambda elite, pool, outside, domains: (elite, outside)
        inst._build_near_miss_list = lambda missed: []
        inst._near_miss_candidates = lambda missed: []
        for uc in (cands := scored(n)):
            uc["elite_assessment"] = {}
            uc["elite_status"] = "ELITE"
        final, universe = inst._select_elite_use_cases(cands, [], {})
        return len(seen["pool"]), len(final), len(universe)
    pool, final, universe = elite(150)
    assert pool < 150 and universe == 150, "the cut cards stay in the universe as not selected"
    assert elite(80) == (80, 80, 80)
