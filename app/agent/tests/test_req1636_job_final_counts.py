import ast
import types

import pytest

from _agentload import agent_ast, load_agent_namespace


class _Jobs:
    def __init__(self, tags, fail=None):
        self.tags, self.fail, self.updates = dict(tags), fail, []

    def get(self, job_id):
        return types.SimpleNamespace(settings=types.SimpleNamespace(tags=dict(self.tags)))

    def update(self, job_id, new_settings=None, fields_to_remove=None):
        if self.fail:
            raise self.fail
        self.updates.append((job_id, fields_to_remove))
        self.tags = dict(new_settings.tags)


def _client(tags, fail=None):
    return types.SimpleNamespace(jobs=_Jobs(tags, fail))


_LIVE = {"dbx_inspire_ai_session_id": "42", "dbx_inspire_ai_run_type": "discovery", "dbx_inspire_ai_usecases": "0",
         "dbx_inspire_ai_domains": "0", "dbx_inspire_ai_subdomains": "0", "dbx_inspire_ai_business": "acme"}
_COUNTS = {"dbx_inspire_ai_usecases": "7", "dbx_inspire_ai_domains": "3", "dbx_inspire_ai_subdomains": "5"}


def test_final_counts_land_on_the_job_and_other_tags_stay():
    w = _client(_LIVE)
    load_agent_namespace()["inspire_retag_job_counts"](_COUNTS, w=w, job_id="9")
    got = w.jobs.get(9).settings.tags
    assert {k: got[k] for k in _COUNTS} == _COUNTS
    assert got["dbx_inspire_ai_session_id"] == "42" and got["dbx_inspire_ai_business"] == "acme"
    assert got["dbx_inspire_ai_run_type"] == "discovery"


def test_an_api_failure_only_warns(caplog):
    w = _client(_LIVE, fail=RuntimeError("PERMISSION_DENIED"))
    load_agent_namespace()["inspire_retag_job_counts"](_COUNTS, w=w, job_id="9")
    assert "were not updated" in caplog.text


def test_a_programming_error_is_not_swallowed():
    w = _client(_LIVE, fail=TypeError("bad call"))
    with pytest.raises(TypeError):
        load_agent_namespace()["inspire_retag_job_counts"](_COUNTS, w=w, job_id="9")


def test_discovery_finish_writes_the_counts_to_the_job():
    calls = [n for n in ast.walk(agent_ast()) if isinstance(n, ast.Call) and getattr(n.func, "id", "") == "inspire_retag_job_counts"
             and n.args and getattr(n.args[0], "id", "") == "_final_counts"]
    assert calls


def test_implement_job_tags_hold_slug_and_id():
    ns = load_agent_namespace()
    me = types.SimpleNamespace(business_name="acme", _launcher_source=lambda: "Inspire App")
    cls = next(v for v in ns.values() if isinstance(v, type) and "_implement_identity_tags" in v.__dict__)
    tags = cls.__dict__["_implement_identity_tags"](me, "uc7", (42, "uc7", 3), "Churn Risk Score")
    assert tags["dbx_inspire_ai_usecase"] == "churn_risk_score" and tags["dbx_inspire_ai_usecase_id"] == "uc7"
