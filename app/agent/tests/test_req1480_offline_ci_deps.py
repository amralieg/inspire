import importlib.util
import os

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
SHA = "b" * 40


def _load():
    spec = importlib.util.spec_from_file_location("serverless_ci", os.path.join(SCRIPTS, "serverless_ci.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


ci = _load()


def test_req1480_wheelhouse_makes_the_run_environment_skip_the_package_repository():
    p = ci.build_payload(SHA, "py", "1/4", "", "/nb", "/snap", wheels="/Volumes/c/s/wheels")
    deps = p["environments"][0]["spec"]["dependencies"]
    assert deps[:3] == ["--no-index", "--find-links", "/Volumes/c/s/wheels"] and "pytest" in deps


def test_req1480_without_a_wheelhouse_the_dependency_list_is_unchanged():
    deps = ci.build_payload(SHA, "py", "1/4", "", "/nb", "/snap")["environments"][0]["spec"]["dependencies"]
    assert deps == list(ci.PIP_DEPS)
