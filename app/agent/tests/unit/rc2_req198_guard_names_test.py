import pytest
from v207_app_reads_after_build_test import _inlined


def test_req_198_a_source_reading_a_name_nothing_defines_is_reported(agent_ns):
    assert agent_ns["implement_unbound_names"]("def f():\n    return INSPIRE_ONE_MODEL_FAMILIES\n") == ["INSPIRE_ONE_MODEL_FAMILIES"]
    assert agent_ns["implement_unbound_names"]("X = 1\ndef f():\n    return X + len([])\n") == []


def test_req_198_the_sources_a_generated_notebook_inlines_read_no_agent_only_name(agent_ns):
    assert agent_ns["implement_unbound_names"](_inlined(agent_ns)) == []
