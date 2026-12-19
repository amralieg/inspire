"""REQ-593d/593e: the job profiles only the tables the person's own token can read (the list the App hands over in 20_readable_tables)."""
import os

import pytest

from v120_artifacts_support import FakeSpark, make_inspire


def _deep(agent_ns, names):
    agent_ns["READABLE_TABLES"]["names"] = agent_ns["parse_readable_tables"](names)
    try:
        return agent_ns["DeepEvidence"](FakeSpark(responder=lambda s: []), "Standard Discovery", make_inspire(agent_ns).logger)
    finally:
        pass


def test_a_table_off_the_readable_list_is_never_read(agent_ns):
    try:
        deep = _deep(agent_ns, '["main.s.orders"]')
        assert deep.is_policied("main.s.secret")
        assert deep.is_policied("`main`.`s`.`orders` + main.s.secret")
        with pytest.raises(agent_ns["DeepEvidencePolicied"]):
            deep._read("row_count", "main.s.secret", "SELECT COUNT(*) FROM main.s.secret")
        assert deep.spark.statements == []
    finally:
        agent_ns["READABLE_TABLES"]["names"] = None


def test_a_listed_table_and_a_run_with_no_list_are_read_as_before(agent_ns):
    try:
        deep = _deep(agent_ns, '["main.s.orders"]')
        assert not deep.is_policied("MAIN.S.Orders")
        assert not deep.is_policied("system.query.history")
        deep = _deep(agent_ns, "")
        assert not deep.is_policied("main.s.secret")
    finally:
        agent_ns["READABLE_TABLES"]["names"] = None


def test_the_notebook_reads_the_job_parameter():
    import json
    import os
    path = os.path.join(os.path.dirname(__file__), "..", "..", "agent", "dbx_inspire_ai_agent.ipynb")
    code = "".join("".join(c["source"]) for c in json.load(open(path))["cells"] if c["cell_type"] == "code")
    assert 'dbutils.widgets.get("20_readable_tables")' in code
    assert 'READABLE_TABLES["names"] = parse_readable_tables(' in code


def test_the_launcher_forwards_the_job_only_params_to_the_child_run(agent_ns):
    """REQ-1469: the child run the launcher starts got only the widget names, so it lost 20_readable_tables and 21_metadata_snapshot and
    refused with 'the readable-table list ... missing' (a discovery that ended with no use cases)."""
    import sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from _agentload import agent_source
    assert set(agent_ns["_JOB_ONLY_PARAM_NAMES"]) == {"20_readable_tables", "21_metadata_snapshot"}
    assert not set(agent_ns["_JOB_ONLY_PARAM_NAMES"]) & set(agent_ns["_NOTEBOOK_WIDGET_NAMES"])  # no widget exists for them
    main_src = agent_source()[agent_source().index("def main():"):]
    assert "for _wn in _NOTEBOOK_WIDGET_NAMES + _JOB_ONLY_PARAM_NAMES:" in main_src
