import importlib.util
import pathlib

P = pathlib.Path(__file__).resolve().parents[3] / "scripts" / "shell_import_check.py"
spec = importlib.util.spec_from_file_location("sic", P)
sic = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sic)


def test_planted_third_party_imports_are_flagged_and_good_ones_pass():
    assert sic.findings("import json\nfrom fastapi import FastAPI\nimport shell_core\n", {"shell_core"}) == []
    assert len(sic.findings("import requests\n")) == 1
    assert len(sic.findings("try:\n    import yaml\nexcept ImportError:\n    yaml = None\n")) == 1
    assert len(sic.findings("x = __import__('requests')\n")) == 1
    assert sic.findings("def f():\n    import sqlglot\n") == []


def test_the_shipped_shell_server_modules_import_only_what_the_apps_runtime_installs(capsys):
    assert sic.main() == 0, capsys.readouterr().out
