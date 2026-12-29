import importlib.util
import os

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
SHA = "c" * 40


def _load(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(SCRIPTS, name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


ci = _load("serverless_ci")


def test_a_suite_that_installs_no_pip_dependency_asks_the_environment_for_none():
    for suite in ("backend", "frontend", "shell", "appzip", "livewalk"):
        spec = ci.build_payload(SHA, suite, "1/1", "", "/nb", "/snap")["environments"][0]["spec"]
        assert spec["dependencies"] == [], suite
    assert ci.build_payload(SHA, "py", "1/1", "", "/nb", "/snap")["environments"][0]["spec"]["dependencies"] == list(ci.PIP_DEPS)


def test_the_gate_ships_wheels_unless_the_repository_is_asked_for(monkeypatch):
    seen = []
    monkeypatch.setattr(ci, "gate", lambda *a, **k: seen.append(k["wheel_bundle"]) or 0)
    monkeypatch.setattr(ci, "gate_profiles", lambda p: ["my-uae"])
    monkeypatch.setattr(ci, "gate_jobs", lambda s: None)
    for extra in ([], ["--pip-from-repository"], ["--wheel-bundle"]):
        ci.main_gate(["--sha", SHA] + extra, apis={"my-uae": object()})
    assert seen == [True, False, True]
