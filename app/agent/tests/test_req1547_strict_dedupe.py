"""REQ-1547 (D-C122-7): above 100 use cases the dedupe merges every near-duplicate pair and removes nothing that is not a
duplicate; at 100 or fewer the result is today's. User-named use cases survive."""
import json

from strict_portfolio_fixtures import new_instance, no_step, portfolio


class Reviewer:
    """Stub ai_agent.run_worker for REVIEW_USE_CASES_PROMPT: `mode` keep_all answers every id; drop_last drops the last `n`."""

    def __init__(self, mode="keep_all", n=0):
        self.mode, self.n, self.prompts = mode, n, []
        self.prompt_templates = {}

    def run_worker(self, step_name, worker_prompt_path, prompt_vars, response_schema=None, **kw):
        self.prompts.append(prompt_vars)
        ids = [line.split("|")[1].strip() for line in prompt_vars["use_case_markdown"].splitlines()[2:] if line.startswith("|")]
        if self.mode == "drop_last":
            ids = ids[:-self.n]
        return "ID\n" + "\n".join(ids)


def run(ns, ucs, reviewer):
    ns["get_models_by_type"] = lambda _kind: [{"llm_endpoint_name": "m", "name": "m"}]
    ns["get_context_limit_chars_for_model"] = lambda *a, **k: 10 ** 9
    inst = new_instance(ns, ai_agent=reviewer, current_language="English", user_generation_instructions="",
                        user_business_domains=[], feedback_rejected={})
    inst._register_scan_ledger = lambda batch: batch
    inst._scan_store = lambda: None
    inst._pipeline_step = no_step
    return inst._deduplicate_use_cases(ucs, rank=inst._final_rank_key)


def test_150_with_40_planted_twins_merges_all_40_and_removes_no_distinct(agent_ns):
    ucs = portfolio(150, dupes=40)
    kept = run(agent_ns, ucs, Reviewer("keep_all"))
    names = {uc["No"] for uc in kept}
    assert len(kept) == 110, f"expected 110 after merging 40 twins, got {len(kept)}"
    for k in range(40):  # each pair: exactly one of the two survives
        assert len({ucs[k]["No"], ucs[110 + k]["No"]} & names) == 1
    assert all(ucs[i]["No"] in names for i in range(40, 110)), "a distinct use case was removed"


def test_above_100_restores_a_distinct_use_case_the_model_removed(agent_ns):
    ucs = portfolio(150, dupes=40)
    kept = run(agent_ns, ucs, Reviewer("drop_last", n=60))  # the model also drops 20 distinct ones (indices 90..109)
    names = {uc["No"] for uc in kept}
    assert all(ucs[i]["No"] in names for i in range(110)), "a distinct use case the model removed was not restored"
    assert len(kept) == 110


def test_at_100_or_fewer_behaviour_is_unchanged(agent_ns):
    ucs = portfolio(80, dupes=20)
    kept = run(agent_ns, ucs, Reviewer("keep_all"))
    assert len(kept) == 80, "at 100 or fewer the model's answer is final: no deterministic merge"
    kept = run(agent_ns, portfolio(80, dupes=20), Reviewer("drop_last", n=10))
    assert len(kept) == 70


def test_above_100_prompt_says_strict(agent_ns):
    reviewer = Reviewer("keep_all")
    run(agent_ns, portfolio(120, dupes=5), reviewer)
    assert "STRICT" in reviewer.prompts[0]["generation_instructions_section"]
    small = Reviewer("keep_all")
    run(agent_ns, portfolio(60, dupes=5), small)
    assert "STRICT" not in small.prompts[0]["generation_instructions_section"]


def test_user_named_use_case_survives_the_strict_merge(agent_ns):
    ucs = portfolio(150, dupes=40)
    name = ucs[110]["Name"]  # a planted twin the user named verbatim
    ucs[110]["user_named"] = name
    kept = run(agent_ns, ucs, Reviewer("keep_all"))
    assert ucs[110]["No"] in {uc["No"] for uc in kept}
