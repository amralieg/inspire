import pytest

pytest.importorskip("pandas")


def test_a_grouping_run_on_the_shared_namespace_records_its_grouping(agent_ns):
    import pandas as pd
    records = pd.DataFrame({"store": [1, 2] * 5, "paid": [1.0] * 10})
    agent_ns["inspire_group_records"](records, group_by="store", out=lambda *_a: None)
    agent_ns["V221_PROBE"] = "set"
    assert agent_ns["INSPIRE_RUN_GROUPING"]["group_by"] == ["store"]


def test_the_next_test_never_sees_the_grouping_or_names_the_last_test_added(agent_ns):
    assert "INSPIRE_RUN_GROUPING" not in agent_ns
    assert "V221_PROBE" not in agent_ns


@pytest.fixture(scope="module")
def own_ns():
    """The pattern 14 test files use: their own fixture over the cached shared namespace, never asking for `agent_ns`."""
    from _agentload import load_agent_namespace
    return load_agent_namespace()


def test_a_test_that_rebinds_a_name_through_its_own_ns_fixture(own_ns):
    """REQ-0048: rc7_fix_tags_test (via v140 `_inspire`) rebinds implement_app_models on this namespace."""
    own_ns["implement_app_models"] = lambda: []
    own_ns["V221_OWN_PROBE"] = "set"


def test_the_next_test_gets_the_real_name_back_after_an_own_ns_rebind(own_ns):
    assert "V221_OWN_PROBE" not in own_ns
    assert own_ns["implement_app_models"].__name__ == "implement_app_models", "the lambda a polluter bound must not survive"
