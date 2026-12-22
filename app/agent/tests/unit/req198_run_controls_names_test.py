import pytest

from v120_genie_support import build_inspire, make_uc


def test_req_198_the_rendered_run_controls_cell_reads_no_name_it_never_defines(agent_ns):
    inst = build_inspire(agent_ns)
    uc = make_uc()
    source = inst._genie_run_controls_source(uc, inst._genie_notebook_spec(uc), "")
    assert agent_ns["inspire_undefined_names"](source) == []


def test_req_198_a_cell_that_reads_an_agent_only_name_is_named(agent_ns):
    names = agent_ns["inspire_undefined_names"]
    assert names("def guard():\n    return INSPIRE_ONE_MODEL_FAMILIES\n") == ["INSPIRE_ONE_MODEL_FAMILIES"]
    assert names("INSPIRE_ONE_MODEL_FAMILIES = {}\ndef guard():\n    return INSPIRE_ONE_MODEL_FAMILIES, len, dbutils\n") == []


def test_req_198_the_build_stops_when_the_cell_would_raise_a_name_error(agent_ns, monkeypatch):
    inst = build_inspire(agent_ns)
    uc = make_uc()
    spec = inst._genie_notebook_spec(uc)
    monkeypatch.setitem(inst._genie_run_controls_source.__globals__, "GENIE_RUN_CONTROLS_TEMPLATE",
                        agent_ns["GENIE_RUN_CONTROLS_TEMPLATE"] + "\ndef _leak():\n    return TECHNIQUE_EXECUTION_FAMILY_ONLY\n")
    with pytest.raises(ValueError, match="TECHNIQUE_EXECUTION_FAMILY_ONLY"):
        inst._genie_run_controls_source(uc, spec, "")
