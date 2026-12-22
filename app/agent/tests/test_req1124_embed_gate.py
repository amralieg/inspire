import importlib.util
import pathlib

HERE = pathlib.Path(__file__).resolve().parents[1] / "agent" / "app_shell"
spec = importlib.util.spec_from_file_location("embed_mod", HERE / "embed.py")
E = importlib.util.module_from_spec(spec)
spec.loader.exec_module(E)


def test_planted_import_is_flagged(tmp_path):
    (tmp_path / "app.py").write_text("import json\nimport requests\n")
    req = tmp_path / "requirements.txt"
    req.write_text("fastapi>=0.1\n")
    found = E.server_import_problems(str(tmp_path), str(req))
    assert found and "requests" in found[0]


def test_declared_import_passes(tmp_path):
    (tmp_path / "app.py").write_text("import json\nimport fastapi\n")
    req = tmp_path / "requirements.txt"
    req.write_text("# c\nfastapi>=0.1\n")
    assert E.server_import_problems(str(tmp_path), str(req)) == []


def test_real_server_is_clean():
    assert E.server_import_problems() == []
