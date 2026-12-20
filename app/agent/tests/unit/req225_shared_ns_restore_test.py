import pytest

from _agentload import load_agent_namespace


@pytest.fixture(scope="module")
def own_ns():
    return load_agent_namespace()


def test_a_stub_set_through_a_module_fixture_on_the_shared_namespace_is_undone_after_the_test(own_ns):
    assert own_ns["implement_app_models"](), "the roster lists the endpoints the App is built with"
    own_ns["implement_app_models"] = lambda: []


def test_the_next_test_sees_the_shared_namespace_as_it_was_loaded(agent_ns):
    assert agent_ns["implement_app_models"](), "REQ-225: a stub left by an earlier test never reaches this one"
