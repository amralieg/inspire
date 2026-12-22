import pytest


@pytest.mark.parametrize("text", [
    "Fit one model for all groups, not one per group.",
    "Use a single model for every group.",
    "Build it without grouping.",
    "Keep the data ungrouped.",
])
def test_REQ_199_a_vibe_asking_for_one_model_names_the_global_grouping(agent_ns, text):
    assert agent_ns["implement_vibe_grouping"]([text]) == ["all"]


def test_REQ_199_a_vibe_about_another_measure_names_no_grouping_must_exclude(agent_ns):
    assert agent_ns["implement_vibe_grouping"](["Show one model per region and put the riskiest customers first"]) == []
