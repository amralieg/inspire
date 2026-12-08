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


def test_verify_skips_app_checks_when_a_pat_gets_401_from_the_app(monkeypatch, tmp_path):
    import io
    import tarfile
    import urllib.error
    from types import SimpleNamespace as NS
    (tmp_path / "release").mkdir()
    (tmp_path / "release" / "manifest.json").write_text(json.dumps({"version": "1.0.0"}))
    with tarfile.open(tmp_path / "release" / "inspire-assets.tar", "w") as tar:
        data = json.dumps({"files": []}).encode()
        info = tarfile.TarInfo("manifest.json")
        info.size = len(data)
        tar.addfile(info, io.BytesIO(data))

    def http(url, bearer):
        raise urllib.error.HTTPError(url, 401, "Unauthorized", {}, None)

    app = NS(service_principal_client_id="sp", active_deployment=None, url="https://app", compute_status=None,
             app_status=None, description="d")
    w = NS(apps=NS(get=lambda name: app), catalogs=NS(list=lambda: []), workspace=NS(list=lambda *a, **k: []))
    monkeypatch.setattr(rc, "token", lambda: "dapi-pat")
    monkeypatch.setattr(rc, "http", http)
    monkeypatch.setattr(rc, "statement", lambda *a, **k: [])
    monkeypatch.setattr(rc, "installer_module", lambda: NS(assets_root_for=lambda *a: "/r", assets_build_id=lambda f: "b", ASSETS_PARENT="/p"))
    monkeypatch.setattr(rc, "W40", tmp_path)
    monkeypatch.setattr(rc.subprocess, "run", lambda *a, **k: None)
    result = rc.verify(w, "t", "", "app", "k", tmp_path)
    assert result["app_checks"].startswith("skipped: the profile token is a PAT")
    assert result["app"] == "app" and "defaults_status" not in result


def test_install_gate_defers_app_side_fields_when_app_checks_were_skipped(capsys):
    skipped = {"result": "SUCCESS", "envSkipsSetupWizard": None, "app_checks": "skipped: the profile token is a PAT"}
    assert rc.install_failures(skipped) == []
    assert "deferred to the serverless walk" in capsys.readouterr().out
    assert rc.install_failures({**skipped, "result": "FAILED"}) != []


def test_install_gate_still_fails_when_app_checks_ran(capsys):
    assert len(rc.install_failures({"result": "SUCCESS", "envSkipsSetupWizard": False})) == 1
    assert "deferred" not in capsys.readouterr().out
