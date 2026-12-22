import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

def test_undeclared_imports(tmp_path):
    (tmp_path / "a.py").write_text("import json\nimport requests\n")
    assert C.check("undeclared_imports", {"dir": str(tmp_path)}) == ["a.py imports requests"]
    assert C.check("undeclared_imports", {"dir": str(tmp_path), "declared": ["requests"]}) == []


def test_real_server_is_clean():
    server = pathlib.Path(__file__).resolve().parents[1] / "agent" / "app_shell" / "server"
    local = [p.stem for p in server.glob("*.py")]
    req = pathlib.Path(__file__).resolve().parents[1] / "requirements.txt"
    assert C.check("undeclared_imports", {"dir": str(server), "local": local, "requirements": str(req)}) == []
