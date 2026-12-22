import importlib.util
import pathlib
import sys
import types

RELEASE = pathlib.Path(__file__).resolve().parents[1] / "release"


def load(tmp, monkeypatch):
    settings = tmp / "settings.json"
    settings.write_text('{"work": "%s", "assets_cache": "%s", "leak_scan": "%s", "extra_leak_pattern": "zzzz"}' % (tmp, tmp / "cache", tmp / "settings.json"))
    monkeypatch.setenv("INSPIRE_RC_SETTINGS", str(settings))
    sys.path.insert(0, str(RELEASE))
    try:
        spec = importlib.util.spec_from_file_location("rc_release_c141", RELEASE / "rc_release.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
    finally:
        sys.path.remove(str(RELEASE))
    mod.W22 = tmp
    mod.rc_settings.require_tools = lambda *a, **k: None
    return mod


def test_a_finished_dry_b_run_prunes_its_own_folder_and_keeps_a(tmp_path, monkeypatch):
    mod = load(tmp_path, monkeypatch)
    for name in ("v1.0.0-rc.1-dry", "v1.0.0-rc.1-dry-a", "v1.0.0-rc.1-dry-b"):
        (tmp_path / name / "release").mkdir(parents=True)
    monkeypatch.setattr(mod, "require_final_notes", lambda a: None)
    monkeypatch.setattr(mod, "leak_scan", lambda *a: [])
    monkeypatch.setattr(mod, "notes_text", lambda *a: "")
    monkeypatch.setattr(mod, "build", lambda a, w: {})
    monkeypatch.setattr(sys, "argv", ["rc_release", "v1.0.0-rc.1", str(tmp_path), str(tmp_path), "--dry-run", "--work", "v1.0.0-rc.1-dry-b", "--assets", str(tmp_path)])
    try:
        mod.main()
    except SystemExit as exc:
        assert not exc.code, exc
    assert not (tmp_path / "v1.0.0-rc.1-dry-b").exists()
    assert (tmp_path / "v1.0.0-rc.1-dry-a").exists()
