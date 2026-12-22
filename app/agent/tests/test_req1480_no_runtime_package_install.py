import importlib.util
import os

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")


def load():
    spec = importlib.util.spec_from_file_location("serverless_ci_runner", os.path.join(SCRIPTS, "serverless_ci_runner.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_nothing_is_installed_when_every_dependency_is_already_importable():
    mod = load()
    assert mod.missing_deps(mod.PIP_DEPS, lambda name: True) == []


def test_only_the_dependencies_the_image_lacks_are_installed():
    mod = load()
    seen = []

    def importable(name):
        seen.append(name)
        return name not in ("pptx", "duckdb")

    assert mod.missing_deps(mod.PIP_DEPS, importable) == ["duckdb", "python-pptx"]
    assert "pytest_timeout" in seen and "databricks.sdk" in seen
