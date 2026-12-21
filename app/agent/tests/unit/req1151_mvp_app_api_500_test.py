"""REQ-1151: a generated MVP App answered HTTP 500 on GET /api/app because it was built from a shell older than dev
(`No module named requests`). The route answers 200 on the Apps runtime (no requests, no SDK), the shell the installer
embeds is the shell on disk, and a planted foreign import is caught at every module."""
import base64
import json
import os
import sys
import zlib

import pytest

import v141_app_shell_test as base

SERVER, ROOT = base.SERVER, base.ROOT


def _embedded():
    with open(os.path.join(ROOT, "agent", "app_shell", "app_shell.b64"), encoding="utf-8") as handle:
        return json.loads(zlib.decompress(base64.b64decode(handle.read())))["files"]


def test_get_api_app_answers_200_with_pages_when_requests_and_the_sdk_are_not_installed(tmp_path, monkeypatch):
    for name in ("requests", "databricks", "databricks.sdk", "databricks.sdk.core"):
        monkeypatch.setitem(sys.modules, name, None)  # the Apps runtime installs only fastapi and uvicorn
    s, _sp, _user, _made = base.shell(tmp_path)
    status, body = base.call(s, "GET", "/api/app")
    assert status == 200, body
    assert isinstance(body["pages"], list) and len(body["pages"]) > 0
    json.dumps(body)  # the answer serialises


def test_the_shell_the_installer_embeds_is_the_shell_on_disk_so_no_app_is_built_from_an_older_shell():
    files = _embedded()
    on_disk = {f: open(os.path.join(SERVER, f), "rb").read() for f in os.listdir(SERVER) if f.endswith(".py")}
    embedded = {os.path.basename(n): v for n, v in files.items() if n.endswith(".py")}
    assert on_disk and set(on_disk) <= set(embedded), sorted(set(on_disk) - set(embedded))
    stale = [n for n, raw in on_disk.items() if embedded[n].encode() != raw and embedded[n] != raw.decode()]
    assert stale == [], f"embedded shell older than the source: {stale}"


@pytest.mark.parametrize("module", sorted(f for f in os.listdir(SERVER) if f.endswith(".py")))
def test_every_shell_module_is_free_of_imports_the_apps_runtime_lacks_and_a_planted_one_is_caught(module):
    source = open(os.path.join(SERVER, module), encoding="utf-8").read()
    assert base._foreign_imports(module, source) == []
    planted = source + "\n\ndef _planted():\n    import requests\n"
    assert any(hit[2] == "requests" for hit in base._foreign_imports(module, planted))
