import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
import demo_signal  # noqa: E402

AI_KINDS = ("watch_act_agent", "exception_workflow_agent", "outreach_agent", "root_cause_agent", "written_commentary", "taxonomy_mapping",
            "lookalikes", "cross_domain_assistant", "entity_matching_ai", "next_best_action_ai", "data_agent_ai")


def test_every_ai_kind_has_exactly_one_planted_signal_generator():
    assert set(demo_signal.GENERATORS) == set(AI_KINDS)


def test_each_generator_plants_a_signal_that_its_one_check_recovers():
    for kind in AI_KINDS:
        data = demo_signal.plant(kind, rows=400, seed=3)
        assert data["label_column"] in data["rows"][0] and data["signal_column"] in data["rows"][0], kind
        assert demo_signal.check(kind, data), kind


def test_the_check_rejects_data_with_the_signal_removed():
    for kind in AI_KINDS:
        data = demo_signal.plant(kind, rows=400, seed=3, signal=False)
        assert not demo_signal.check(kind, data), kind


def test_planting_is_deterministic_for_a_seed():
    assert demo_signal.plant("outreach_agent", 50, 9) == demo_signal.plant("outreach_agent", 50, 9)
