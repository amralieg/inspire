"""REQ-147: an MVP build either publishes its App or tells the person the named cause.

Driven through the real build-attempts loop (`_implement_attempts`) and the real App deployment step (`_implement_app_deployment`); only the
platform API (`_implement_api`) is a mock client. One client fails the first deployment and accepts the second (the App is published); one
always fails (the build stops after its attempts and the status message names each cause, never a blank or a generic line)."""
import time

import pytest

from v120_artifacts_support import make_inspire

CAUSE = "the App could not start: port 8000 was not open"


class _Client:
    """A mock platform client: deployments in `outcomes` order, each one SUCCEEDED or FAILED with a message."""

    def __init__(self, outcomes):
        self.outcomes = list(outcomes)
        self.posts = 0

    def __call__(self, method, path, body=None):
        assert path.endswith("/deployments"), path
        self.posts += 1
        ok = self.outcomes.pop(0) if self.outcomes else False
        return {"deployment_id": f"d{self.posts}", "status": {"state": "SUCCEEDED" if ok else "FAILED", "message": "" if ok else CAUSE}}


def _flow(ns, monkeypatch, outcomes):
    monkeypatch.setattr(time, "sleep", lambda s: None)
    inst = make_inspire(ns)
    client = _Client(outcomes)
    inst._implement_api = client
    failed, published = [], []

    def one(target, key, inflight):
        published.append(inst._implement_app_deployment("inspire-app", "/Workspace/app", time.time() + 60, 60, 1))
        return "published"

    inst._implement_one_locked = one
    inst._implement_emit = lambda *a, **k: None
    inst._implement_update = lambda key, **fields: None
    inst._implement_notebook_undo = lambda uc_id, inflight: None
    inst._implement_stopped_fields = lambda key, inflight: {}
    inst._implement_failure_message = lambda error, known: str(error)
    inst._implement_repair = lambda uc_id, step, error, message, attempt, history: {"kind": "retry", "why": "deploy again"}
    inst._implement_repairing = lambda *a, **k: None
    inst._implement_failed = lambda uc_id, key, message, extra, fields: failed.append((message, extra)) or "failed"
    return inst, client, failed, published


def test_a_publish_that_fails_once_and_then_succeeds_is_published(agent_ns, monkeypatch):
    inst, client, failed, published = _flow(agent_ns, monkeypatch, [False, True])
    assert inst._implement_attempts({"use_case_id": "N01-U01"}, "N01-U01", (1, "N01-U01", 1)) == "published"
    assert published == ["d2"] and client.posts == 2 and failed == []


def test_a_publish_that_always_fails_stops_with_the_named_cause(agent_ns, monkeypatch):
    inst, client, failed, published = _flow(agent_ns, monkeypatch, [])
    assert inst._implement_attempts({"use_case_id": "N01-U01"}, "N01-U01", (1, "N01-U01", 1)) == "failed"
    message, extra = failed[0]
    assert published == [] and client.posts == agent_ns["IMPLEMENT_BUILD_ATTEMPTS"]
    assert CAUSE in message and "could not build it" in message, message
    assert extra["attempts"] == agent_ns["IMPLEMENT_BUILD_ATTEMPTS"]


def test_each_different_cause_is_named_per_attempt(agent_ns):
    text = agent_ns["implement_attempts_message"](["the App deployment FAILED: cause A", "the App deployment FAILED: cause B"])
    assert "attempt 1: the App deployment FAILED: cause A" in text and "attempt 2: the App deployment FAILED: cause B" in text
