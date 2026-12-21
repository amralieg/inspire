"""REQ-1547 (D-C122-7, c124f1 review fixes): above 100 use cases a merge the review made stays merged unless the card is clearly
not a duplicate; a merged card names its twin; the run-once guard of REQ-1557 comes first."""
from strict_portfolio_fixtures import make_uc, new_instance, no_step, portfolio
from test_req1547_strict_dedupe import Reviewer, run


class Dropper(Reviewer):
    """The review answers every id except the ones in `drop`."""

    def __init__(self, drop):
        super().__init__("keep_all")
        self.drop = set(drop)

    def run_worker(self, step_name, worker_prompt_path, prompt_vars, response_schema=None, **kw):
        out = super().run_worker(step_name, worker_prompt_path, prompt_vars, response_schema, **kw)
        return "\n".join(line for line in out.splitlines() if line not in self.drop)


def reworded_pair_portfolio(total):
    ucs = portfolio(total)
    ucs[0] = make_uc(0, name="Forecast weekly demand for item0", tables="cat.sch.shared")
    ucs[1] = make_uc(1, name="Evaluate stock cover for item0 warehouse", tables="cat.sch.shared, cat.sch.extra")  # other verb, other table set
    return ucs


def test_a_reworded_merge_the_review_made_is_not_restored_above_100(agent_ns):
    ucs = reworded_pair_portfolio(150)
    kept = run(agent_ns, ucs, Dropper({ucs[1]["No"]}))
    assert ucs[1]["No"] not in {uc["No"] for kept_uc in [kept] for uc in kept_uc}, "the review's merge was undone by the heuristic"
    assert len(kept) == 149


def test_a_card_with_no_related_kept_twin_is_still_restored(agent_ns):
    ucs = portfolio(150)
    kept = run(agent_ns, ucs, Dropper({ucs[120]["No"]}))
    assert len(kept) == 150


def test_strict_merge_names_the_twin_it_merged_into(agent_ns):
    ucs = portfolio(150, dupes=10)
    kept = run(agent_ns, ucs, Reviewer("keep_all"))
    kept_ids = {uc["No"] for uc in kept}
    merged = [uc for uc in ucs if uc["No"] not in kept_ids]
    assert len(merged) == 10 and all(uc.get("merged_into") in kept_ids for uc in merged)
    for uc in merged:  # the twin it names is the one with the same tables
        twin = next(k for k in kept if k["No"] == uc["merged_into"])
        assert twin["Tables Involved"] == uc["Tables Involved"]


def test_reviewed_set_skips_the_review_and_the_strict_merge(agent_ns):
    ucs = portfolio(150, dupes=10)
    reviewer = Reviewer("keep_all")
    ns = agent_ns
    ns["get_models_by_type"] = lambda _kind: [{"llm_endpoint_name": "m", "name": "m"}]
    inst = new_instance(ns, ai_agent=reviewer, current_language="English", user_generation_instructions="",
                        user_business_domains=[], feedback_rejected={})
    inst._pipeline_step = no_step
    inst._dedup_reviewed_cards = {id(uc): True for uc in ucs}
    inst._dedup_reviewed_keys = {"x"}
    assert inst._deduplicate_use_cases(ucs, rank=inst._final_rank_key) is ucs
    assert not reviewer.prompts
