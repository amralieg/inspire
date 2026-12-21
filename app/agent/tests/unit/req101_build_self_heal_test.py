"""REQ-101 (c133f00): a failing build retries with the error fed to its fixer, and keeps the earlier attempts in view.

Row-named proof, ALREADY-ON-DEV: it runs the real _implement_one retry loop (v154 harness), only the model call and the notebook are faked.
"""
from v154_self_heal_test import TARGET, _inspire, _repairs  # noqa: F401


def test_req101_a_failed_build_is_retried_with_the_error_fed_to_the_fixer(agent_ns, monkeypatch):
    error = agent_ns["ImplementNotebookFailed"]("the preview run did not write usable rows: NameError: name 'df2' is not defined")
    inst = _inspire(agent_ns, monkeypatch, [error, "ready"], picks=[{"repair": "rebuild_with_error", "why": "Genie fixes the failing code"}])
    assert inst._implement_one(TARGET) == "ready"
    [(kind, prompt, _schema)] = inst.prompts
    assert kind == "repair" and "NameError: name 'df2' is not defined" in prompt, "the fixer is shown the error"
    assert inst.locked_targets[1]["_implement_repair"]["error"] == str(error), "attempt 2 is built with the error"
    assert _repairs(inst)[0]["message"].startswith("Attempt 2 of 3: go/inspire is fixing it")


def test_req101_the_fixer_sees_what_earlier_attempts_tried(agent_ns, monkeypatch):
    failed = agent_ns["ImplementNotebookFailed"]
    inst = _inspire(agent_ns, monkeypatch, [failed("KeyError: 'segment'"), failed("KeyError: 'region'"), "ready"],
                    picks=[{"repair": "rebuild_with_error", "why": "a"}, {"repair": "rebuild_with_error", "why": "b"}])
    assert inst._implement_one(TARGET) == "ready"
    second = inst.prompts[1][1]
    assert "- attempt 1: KeyError: 'segment' (repair: rebuild_with_error)" in second and "Attempt: 2 of 3" in second
