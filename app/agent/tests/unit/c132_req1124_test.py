"""REQ-1124: a generated MVP App must not answer 500 on /api/app because a shell module imports `requests`,
which the Apps runtime (requirements.txt: fastapi, uvicorn) does not install. Fix is on dev; this proves it, row-named."""
import ast
import base64
import json
import os
import zlib

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "agent", "app_shell")


def _requests_imports(source):
    return [n.lineno for n in ast.walk(ast.parse(source))
            if (isinstance(n, ast.Import) and any(a.name.split(".")[0] == "requests" for a in n.names))
            or (isinstance(n, ast.ImportFrom) and (n.module or "").split(".")[0] == "requests")]


def test_req1124_no_shell_module_imports_requests_and_requirements_do_not_install_it():
    server = os.path.join(ROOT, "server")
    names = [n for n in os.listdir(server) if n.endswith(".py")]
    assert names
    for n in names:
        with open(os.path.join(server, n), encoding="utf-8") as h:
            assert _requests_imports(h.read()) == [], n
    with open(os.path.join(ROOT, "..", "..", "requirements.txt"), encoding="utf-8") as h:
        assert "requests" not in h.read().lower()


def test_req1124_embedded_shell_the_installer_ships_has_no_requests_import_and_a_planted_one_is_caught():
    with open(os.path.join(ROOT, "app_shell.b64"), encoding="utf-8") as h:
        files = json.loads(zlib.decompress(base64.b64decode(h.read())))["files"]
    py = {n: v for n, v in files.items() if n.endswith(".py")}
    assert py
    assert {n: _requests_imports(v) for n, v in py.items() if _requests_imports(v)} == {}
    assert _requests_imports("def f():\n    import requests\n") == [2]
    assert _requests_imports("from requests import Session\n") == [1]
    assert _requests_imports("import json\n") == []
