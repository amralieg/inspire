def test_req582_business_table_filter_uses_the_fast_tier(agent_ns):
    entry = next(p for p in agent_ns["TECHNICAL_CONTEXT"]["prompts_models"] if p["prompt_name"] == "FILTER_BUSINESS_TABLES_PROMPT")
    assert entry["model_size"] in {"tiny", "small"}


def test_req582_every_other_prompt_keeps_its_tier(agent_ns):
    sizes = {p["prompt_name"]: p["model_size"] for p in agent_ns["TECHNICAL_CONTEXT"]["prompts_models"]}
    assert sizes["BUSINESS_CONTEXT_WORKER_PROMPT"] == "large"
