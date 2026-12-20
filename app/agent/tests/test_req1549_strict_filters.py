"""REQ-1549 (D-C122-7): above 100 use cases every filter step uses its strict setting; at 100 or fewer behaviour is
unchanged. A user-named use case survives every filter."""
from strict_portfolio_fixtures import make_uc, new_instance, no_step


class Gate:
    def register(self, *_a, **_k):
        return None


def inst(ns, **attrs):
    i = new_instance(ns, user_generation_instructions="", user_business_domains=[], **attrs)
    i._ai_gate = lambda: Gate()
    i._user_use_case_count = lambda: None
    return i


def test_strict_setting_switches_above_100(agent_ns):
    i = inst(agent_ns)
    assert [i._strict_portfolio(n) for n in (0, 80, 100, 101, 150)] == [False, False, False, True, True]


def test_low_stake_floor_is_stricter_above_100(agent_ns):
    def run(n):
        i = inst(agent_ns, deep_evidence={})
        i._kpi_scope_share = lambda *a, **k: 0.015  # above the 1% floor, below the strict floor
        ucs = [make_uc(k, KPIs=[{"name": "m"}]) for k in range(n)]
        ucs[0]["user_named"] = ucs[0]["Name"]
        return i._drop_low_stake_use_cases(ucs)
    assert len(run(80)) == 80
    kept = run(150)
    assert [uc["No"] for uc in kept] == ["UC000"], "strict floor drops the rest; the user-named one stays"


def test_unmeasurable_drops_any_unmeasurable_key_measure_above_100(agent_ns):
    def run(n):
        i = inst(agent_ns)
        ucs = [make_uc(k, KPIs=[{"name": "m", "computable": False, "unmeasurable_reason": "the column is empty"}]) for k in range(n)]
        ucs[0]["user_named"] = ucs[0]["Name"]
        return i._drop_unmeasurable_use_cases(ucs)
    assert len(run(80)) == 80
    assert [uc["No"] for uc in run(150)] == ["UC000"]


def test_hard_veto_filter_drops_weak_scores_above_100(agent_ns):
    def run(n):
        i = inst(agent_ns)
        i._record_gate_drops = lambda ucs: None
        ucs = [make_uc(k, bob_score=4.0) for k in range(n)]
        ucs[0]["user_named"] = ucs[0]["Name"]
        ucs[1]["bob_hard_veto_gate"] = "G1"
        return i._drop_hard_veto_ucs(ucs)
    assert len(run(80)) == 79, "only the vetoed one leaves at 80"
    assert [uc["No"] for uc in run(150)] == ["UC000"]


class Judge:
    def __init__(self, answer):
        self.answer, self.prompts, self.prompt_templates = answer, [], {}

    def run_worker(self, step_name, worker_prompt_path, prompt_vars, response_schema=None, **kw):
        self.prompts.append(prompt_vars)
        ids = [line.split("|")[1].strip() for line in prompt_vars["use_cases_table"].splitlines()[2:] if line.startswith("|")]
        return "\n".join(f"{i},{self.answer}" for i in ids)


def goal(ns, n, answer):
    i = inst(agent_ns_fix(ns), ai_agent=Judge(answer), feedback_rejected={})
    i.user_generation_instructions = "grow weekly sales"
    ucs = [make_uc(k) for k in range(n)]
    ucs[0]["user_named"] = ucs[0]["Name"]
    return i, i._filter_use_cases_by_goal_alignment(ucs)


def agent_ns_fix(ns):
    ns["get_max_context_chars"] = lambda *a, **k: 10 ** 9
    return ns


def test_goal_filter_prompt_is_strict_above_100_and_named_use_case_survives(agent_ns):
    i, kept = goal(agent_ns, 150, "NO")
    assert any("STRICT" in p["generation_instructions_section"] for p in i.ai_agent.prompts)
    assert [uc["No"] for uc in kept] == ["UC000"]
    small, kept = goal(agent_ns, 80, "YES")
    assert not any("STRICT" in p["generation_instructions_section"] for p in small.ai_agent.prompts)
    assert len(kept) == 80
