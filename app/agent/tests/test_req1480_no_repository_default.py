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


def test_failure_class_sweep_names_the_principal_and_job_of_a_repository_failure():
    sweep = _load("failure_class_sweep")

    class Api:
        def get(self, path):
            if "runs/list" in path:
                return {"runs": [{"run_id": 1, "state": {"result_state": "FAILED"}}, {"run_id": 2, "state": {"result_state": "SUCCESS"}}, {"run_id": 3, "state": {"result_state": "FAILED"}}]}
            rid = path.rsplit("=", 1)[1]
            msg = "Failed to resolve package repository settings: permission denied" if rid == "1" else "OOM"
            return {"job_id": 77, "run_name": "j" + rid, "run_as_user_name": "sp-x", "state": {"state_message": msg}, "tasks": []}

    hits = sweep.sweep(Api(), 3)
    assert [(h["run_id"], h["job_id"], h["principal"]) for h in hits] == [(1, 77, "sp-x")]
    lines = []
    assert sweep.main(["--profile", "p"], api=Api(), out=lines.append) == 1 and "1 run(s)" in lines[-1]
    assert sweep.main(["--profile", "p", "--needle", "no such class"], api=Api(), out=lines.append) == 0
