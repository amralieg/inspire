"""A bearer token must come from the profile's own auth (PAT or OAuth), never from `databricks auth token` (OAuth only)."""
import importlib.util
import json
import os
import pathlib
import subprocess
import sys
import tempfile
import types

HERE = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(HERE / "release"))
_dir = pathlib.Path(tempfile.mkdtemp(prefix="c44_pat_"))
(_dir / "s.json").write_text(json.dumps({
    "profile": "pat", "warehouse": "wh", "catalog": "cat", "protected_apps": ["p"], "scratch_app": "scratch",
    "watched_service_principals": ["sp"], "workspace_folder": "folder", "work": str(_dir / "work"),
}), encoding="utf-8")
os.environ["INSPIRE_RC_SETTINGS"] = str(_dir / "s.json")
rc = importlib.import_module("rc_install")


class PatConfig:
    def __init__(self, profile=None, **_):
        assert profile == "pat"
        self.host = "https://h.example"

    def authenticate(self):
        return {"Authorization": "Bearer dapi-pat"}


def _cli_fails_for_pat(monkeypatch):
    def run(cmd, *a, **k):
        if cmd[:3] == ["databricks", "auth", "token"]:
            raise subprocess.CalledProcessError(1, cmd)
        raise AssertionError(cmd)
    monkeypatch.setattr(subprocess, "run", run)


def test_rc_install_token_works_for_a_pat_profile(monkeypatch):
    _cli_fails_for_pat(monkeypatch)
    monkeypatch.setattr(rc, "Config", PatConfig)
    assert rc.token() == "dapi-pat"


def test_semantic_compare_token_works_for_a_pat_profile(monkeypatch):
    _cli_fails_for_pat(monkeypatch)
    fake = types.ModuleType("databricks.sdk.config")
    fake.Config = PatConfig
    monkeypatch.setitem(sys.modules, "databricks.sdk.config", fake)
    spec = importlib.util.spec_from_file_location("c44_semcmp", HERE / "tests" / "scripts" / "semantic_compare.py")
    mod = importlib.util.module_from_spec(spec)
    sys.modules["c44_semcmp"] = mod
    spec.loader.exec_module(mod)
    cls = next(v for v in vars(mod).values() if isinstance(v, type) and hasattr(v, "_fresh_token"))
    client = cls(profile="pat")
    assert client._fresh_token() == "dapi-pat" and client._host == "https://h.example"
