"""REQ-1148 (D-C80-02, keep the warning design): an alert recipient who is not a workspace user is never emailed and never silently dropped.
The alert output is blocked with a message naming the recipient, and the run ends ready_with_warnings (not failed) when only the alert is missing.
An unpublished App still fails the run. Each rule is one check run on the real code (must-keep) and on planted mutants (must-fail)."""
import types

import pytest


def _self(ns, known):
    shell = types.SimpleNamespace(workspace_user=lambda call, email: known.get(email))
    return types.SimpleNamespace(_implement_app_shell=lambda: (None, {"shell_alerts": shell}), _implement_api=lambda *a, **k: {})


def _check(ns, subscribers, final_status):
    me = _self(ns, {"ok@example.com": "ok@example.com"})
    assert subscribers(me, {"alert_recipients": ["ok@example.com"]}), "a workspace user is subscribed"
    with pytest.raises(ns["ImplementBlocked"], match="nobody@example.com"):
        subscribers(me, {"alert_recipients": ["ok@example.com", "nobody@example.com"]})
    asked, held = ["alert"], {"alert": "nobody@example.com is not a user of this workspace"}
    assert final_status(asked, {}, held, 3, []) == "ready_with_warnings", "only the alert is missing: warning, not failure"
    assert final_status(["app", "alert"], {"app": {"state": "ready"}}, {"app": "not published", **held}, 3, []) == "failed", "an unpublished App still fails"


def test_req1148_must_keep_unsendable_recipient_blocks_the_alert_and_the_run_keeps_its_warning(agent_ns):
    _check(agent_ns, agent_ns["DatabricksInspire"]._implement_alert_subscribers, agent_ns["implement_final_status"])


def test_req1148_must_fail_planted_mutants_are_caught(agent_ns):
    real_sub, real_final = agent_ns["DatabricksInspire"]._implement_alert_subscribers, agent_ns["implement_final_status"]
    # mutant 1: the unknown recipient is silently dropped
    dropping = lambda me, outputs: real_sub(me, dict(outputs, alert_recipients=[e for e in outputs["alert_recipients"] if e != "nobody@example.com"]))
    # mutant 2: the open decision flipped, an unsendable recipient fails the whole run
    failing = lambda asked, status, held, version, warnings: "failed" if held else real_final(asked, status, held, version, warnings)
    # mutant 3: a missing alert hides as plain ready
    hiding = lambda asked, status, held, version, warnings: "ready" if held.keys() == {"alert"} else real_final(asked, status, held, version, warnings)
    for sub, final in ((dropping, real_final), (real_sub, failing), (real_sub, hiding)):
        with pytest.raises((AssertionError, pytest.fail.Exception)):
            _check(agent_ns, sub, final)
