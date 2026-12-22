import pathlib
import sys

APP = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(APP / "scripts"))
import serverless_ci_runner as runner  # noqa: E402


def test_req317_a_test_that_imports_an_uninstalled_module_is_named_before_the_run(tmp_path):
    (tmp_path / "t_a.py").write_text("import os\nimport nosuchthirdparty\n")
    (tmp_path / "t_b.py").write_text("import json\nfrom helper import x\n")
    (tmp_path / "helper.py").write_text("x = 1\n")
    found = runner.uninstalled_imports(str(tmp_path), ["t_a.py", "t_b.py"], lambda m: False)
    assert found == {"nosuchthirdparty": ["t_a.py"]}


def test_req317_an_installed_module_is_not_reported(tmp_path):
    (tmp_path / "t_a.py").write_text("import nosuchthirdparty\n")
    assert runner.uninstalled_imports(str(tmp_path), ["t_a.py"], lambda m: True) == {}


def test_req317_module_installed_answers_for_real_modules():
    assert runner.module_installed("json") and not runner.module_installed("nosuchthirdparty")
