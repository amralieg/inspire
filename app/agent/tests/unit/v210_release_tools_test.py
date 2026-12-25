# REQ-C47-008 (never install or deploy on a protected App) is covered by test_prep_never_touches_a_protected_or_foreign_app.
import io
import json
import os
import re
import subprocess
import sys
import tarfile
import types
import zipfile

import pytest

ENVIRONMENT = re.compile(r"/private/tmp|/tmp/inspire|/opt/homebrew|\bmy-[a-z]{3}\b|inspire[_-]kinds|\"[0-9a-f]{16}\"|"
                         r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|CATALOGS = \(\"|adb-[0-9]{6,}")


def _tool_files(release):
    return sorted(name for name in os.listdir(release) if name.endswith((".py", ".sh")))


def test_the_release_tools_are_in_the_repo(release_tool):
    held = _tool_files(release_tool.release)
    for name in ("rc_settings.py", "rc_install.py", "rc_release.py", "isolation.py", "guard_wrapper.py", "rc_stage_remote.py",
                 "kinds_rc.sh", "infra_install.py"):
        assert name in held, name


def test_no_release_tool_names_a_workspace_a_lane_folder_or_a_local_python(release_tool):
    found = {}
    for name in _tool_files(release_tool.release):
        text = open(os.path.join(release_tool.release, name), encoding="utf-8").read()
        hits = sorted({m.group(0) for m in ENVIRONMENT.finditer(text)})
        if hits:
            found[name] = hits
    assert found == {}


def test_the_environment_check_catches_the_values_the_tools_used_to_hard_code():
    for text in ('PROFILE = "my-xyz"', 'W40 = pathlib.Path("/private/tmp/lane/release/work")', 'WAREHOUSE = "0123abcd4567ef89"',
                 'PROTECTED_SP = "aaaaaaaa-1111-2222-3333-bbbbbbbbbbbb"', 'run(["/opt/homebrew/bin/python3", "release.py"])',
                 'CATALOGS = ("team_one", "team_two")', 'HOST = "https://adb-4444444444.4.example.net"', 'APP = "inspire-kinds"'):
        assert ENVIRONMENT.search(text), text


@pytest.mark.parametrize("name", ["rc_install", "rc_release", "isolation", "infra_install"])
def test_each_tool_refuses_to_start_without_its_settings_file(release_tool, monkeypatch, name):
    monkeypatch.delenv("INSPIRE_RC_SETTINGS")
    with pytest.raises(SystemExit, match="set INSPIRE_RC_SETTINGS"):
        release_tool.load(name)


def test_a_settings_file_that_does_not_exist_is_named(release_tool, monkeypatch):
    monkeypatch.setenv("INSPIRE_RC_SETTINGS", str(release_tool.root / "nowhere.json"))
    with pytest.raises(SystemExit, match="nowhere.json, which is not a file"):
        release_tool.load("rc_install")


@pytest.mark.parametrize("key, tool", [("warehouse", "rc_install"), ("watched_service_principals", "rc_install"),
                                       ("extra_leak_pattern", "rc_release"), ("leak_scan", "rc_release"),
                                       ("infra_envs", "infra_install")])
def test_a_missing_setting_stops_the_tool_and_is_named(release_tool, key, tool):
    del release_tool.settings[key]
    with pytest.raises(SystemExit, match=f"has no {key}$"):
        release_tool.load(tool)


def test_an_empty_or_missing_nested_setting_is_named(release_tool):
    release_tool.settings["isolation"]["trees"] = []
    with pytest.raises(SystemExit, match="has no isolation.trees$"):
        release_tool.load("isolation")
    del release_tool.settings["isolation"]
    with pytest.raises(SystemExit, match="has no isolation.watched_apps$"):
        release_tool.load("isolation")


def test_the_settings_reach_every_tool(release_tool):
    install = release_tool.load("rc_install")
    assert (install.PROFILE, install.WAREHOUSE, install.CATALOG, install.SCRATCH_APP, install.WORKSPACE_FOLDER) == (
        "test-profile", "wh0", "test_cat", "scratch-app", "rc_tests")
    assert install.PROTECTED_APPS == {"kept-app", "kept-app-2"} and install.WATCHED_SPS == {"sp-watched"}
    assert str(install.W40) == release_tool.settings["work"]
    release = release_tool.load("rc_release")
    assert release.EXTRA.pattern == "secret-host" and str(release.LEAK_SCAN) == release_tool.settings["leak_scan"]
    assert release.REVIEWED == () and release.LONG_REVIEWED == {}
    isolation = release_tool.load("isolation")
    assert isolation.CATALOGS == ("kept_cat", "lb_cat") and isolation.OWN_PATHS == ("scratch-app", "rc_tests", "/v9.9.9")


class _Calls:
    def __init__(self):
        self.made = []

    def __getattr__(self, name):
        def call(*args, **kwargs):
            self.made.append(name)
            raise RuntimeError("stop here")
        return call


def test_prep_never_touches_a_protected_or_foreign_app(release_tool):
    install = release_tool.load("rc_install")
    for app in ("kept-app", "kept-app-2", "someone-elses-app"):
        w = types.SimpleNamespace(workspace=_Calls())
        with pytest.raises(SystemExit, match="is not a scratch App name of this lane"):
            install.prep(w, "v0.0.1-rc.1", "/Users/<user>/rc_tests/x", app, release_tool.root / "work")
        assert w.workspace.made == [], app


def test_prep_goes_on_to_the_workspace_for_the_scratch_app(release_tool):
    install = release_tool.load("rc_install")
    w = types.SimpleNamespace(workspace=_Calls())
    with pytest.raises(RuntimeError, match="stop here"):
        install.prep(w, "v0.0.1-rc.1", "/Users/<user>/rc_tests/x", "scratch-app", release_tool.root / "work")
    assert w.workspace.made == ["delete", "mkdirs"]


def test_prep_points_the_installer_at_its_stamped_release_not_at_a_dry_run_key(release_tool, monkeypatch):
    # REQ-1442: the installer refuses a release setting that is not its own stamped tag, so a "-dry" staging key must not reach it.
    install = release_tool.load("rc_install")
    monkeypatch.setattr(install, "workspace", types.SimpleNamespace(ImportFormat=types.SimpleNamespace(SOURCE=1, RAW=2),
                                                                    Language=types.SimpleNamespace(PYTHON=3)))
    work = release_tool.root / "work" / "v0.0.1-rc.1-dry"
    (work / "release").mkdir(parents=True)
    (work / "release" / "inspire_installer.py").write_text('RELEASE_TAG = "v0.0.1-rc.1"\nINTERNET_BLOCKED = False\n', encoding="utf-8")
    seen = {}

    class Workspace:
        def delete(self, *a, **k):
            pass

        def mkdirs(self, *a, **k):
            pass

        def import_(self, *a, **k):
            pass

        def upload(self, path, data, **k):
            seen[path] = data
            raise RuntimeError("stop here")

    with pytest.raises(RuntimeError, match="stop here"):
        install.prep(types.SimpleNamespace(workspace=Workspace()), "v0.0.1-rc.1-dry", "/Users/me/x", "scratch-app", work)
    (data,) = seen.values()
    assert json.loads(data)["release"].endswith("/releases/download/v0.0.1-rc.1")


def test_release_base_of_a_dry_run_tag_is_the_installers_own_release_tag(release_tool):
    install = release_tool.load("rc_install")
    assert install.release_base("v1.6.2-rc.9-dry").endswith("/releases/download/v1.6.2-rc.9")
    assert install.release_base("v1.6.2-rc.9").endswith("/releases/download/v1.6.2-rc.9")


def test_a_scratch_app_listed_as_protected_is_still_refused(release_tool):
    release_tool.settings["protected_apps"].append("scratch-app")
    install = release_tool.load("rc_install")
    with pytest.raises(SystemExit, match="is not a scratch App name of this lane"):
        install.prep(types.SimpleNamespace(workspace=_Calls()), "v0.0.1-rc.1", "/Users/me/x", "scratch-app", release_tool.root)


def test_busy_runs_count_only_the_watched_service_principals_and_the_apps_own(release_tool):
    install = release_tool.load("rc_install")
    runs = [types.SimpleNamespace(run_id=1, creator_user_name="sp-watched"), types.SimpleNamespace(run_id=2, creator_user_name="sp-app"),
            types.SimpleNamespace(run_id=3, creator_user_name="a-person"), types.SimpleNamespace(run_id=4, creator_user_name=None)]
    w = types.SimpleNamespace(apps=types.SimpleNamespace(get=lambda name: types.SimpleNamespace(service_principal_client_id="sp-app")),
                              jobs=types.SimpleNamespace(list_runs=lambda active_only: iter(runs)))
    assert install.busy_protected_runs(w, "scratch-app") == [1, 2]


def test_busy_runs_for_an_app_not_created_yet_watch_the_listed_principals_only(release_tool):
    install = release_tool.load("rc_install")

    def missing(name):
        raise RuntimeError("App scratch-app does not exist")
    runs = [types.SimpleNamespace(run_id=1, creator_user_name="sp-watched"), types.SimpleNamespace(run_id=2, creator_user_name="sp-app")]
    w = types.SimpleNamespace(apps=types.SimpleNamespace(get=missing), jobs=types.SimpleNamespace(list_runs=lambda active_only: iter(runs)))
    assert install.busy_protected_runs(w, "scratch-app") == [1]


def test_a_network_error_waits_through_the_net_wait_setting_and_other_errors_do_not(release_tool):
    marker = release_tool.root / "waited"
    release_tool.settings["net_wait"] = [sys.executable, "-c", f"open({str(marker)!r}, 'a').write('x')"]
    install = release_tool.load("rc_install")
    tries = []

    def flaky():
        tries.append(1)
        if len(tries) == 1:
            raise OSError("connection reset by peer")
        return "done"
    assert install.retried(flaky) == "done" and marker.read_text() == "x"

    def broken():
        raise ValueError("bad request")
    with pytest.raises(ValueError):
        install.retried(broken)
    assert marker.read_text() == "x"


def test_the_install_client_waits_for_the_upload_of_the_assets_tar(release_tool, monkeypatch):
    install = release_tool.load("rc_install")
    seen = {}
    monkeypatch.setattr(install, "Config", lambda **kw: seen.setdefault("config", kw))
    monkeypatch.setattr(install, "WorkspaceClient", lambda **kw: seen.setdefault("client", kw))
    install.client()
    assert install.UPLOAD_TIMEOUT_SECONDS == 1800
    assert seen["config"] == {"profile": install.PROFILE, "http_timeout_seconds": 1800}
    assert seen["client"] == {"config": seen["config"]}


def test_the_install_tools_build_their_client_with_the_long_timeout_not_the_default():
    release = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "release")
    for name in ("rc_install.py", "kinds_rc.sh"):
        with open(os.path.join(release, name), encoding="utf-8") as handle:
            text = handle.read()
        assert "WorkspaceClient(profile=" not in text, name


def test_a_release_candidate_tag_needs_single_digits(release_tool):
    install = release_tool.load("rc_install")
    assert install.default_app("v1.4.0-rc.7") == "scratch-app"
    for tag in ("v1.4.0-rc.10", "v1.4.10-rc.1", "v1.4.0"):
        with pytest.raises(SystemExit):
            install.default_app(tag)


def _release(folder, member_text):
    folder.mkdir(parents=True)
    (folder / "inspire_installer.py").write_text("print('installer')\n", encoding="utf-8")
    (folder / "manifest.json").write_text('{"version": "v0.0.1"}', encoding="utf-8")
    with zipfile.ZipFile(folder / "inspire-app.zip", "w") as archive:
        archive.writestr("app/server.js", member_text)
    data = b'{"files": []}'
    with tarfile.open(folder / "inspire-assets.tar", "w") as tar:
        info = tarfile.TarInfo("manifest.json")
        info.size = len(data)
        tar.addfile(info, io.BytesIO(data))
    return folder


def test_the_leak_scan_finds_the_settings_pattern_the_repo_rules_and_long_numbers(release_tool):
    release = release_tool.load("rc_release")
    hits = release.leak_scan(_release(release_tool.root / "work" / "t" / "release", "host secret-host and leaky-word and 5550123456789012"), "notes")
    joined = "\n".join(hits)
    assert len(hits) == 3 and "secret-host" in joined and "leaky-word" in joined and "unreviewed number 5550123456789012" in joined


def test_the_leak_scan_passes_a_clean_release_and_honours_the_reviewed_lists(release_tool):
    release = release_tool.load("rc_release")
    assert release.leak_scan(_release(release_tool.root / "work" / "a" / "release", "nothing to see; leaky-word.example"), "notes") == []
    release_tool.settings["reviewed_leak_lines"] = ["secret-host.example"]
    release_tool.settings["reviewed_long_numbers"] = {"5550123456789012": "a reviewed test id"}
    release = release_tool.load("rc_release")
    assert release.leak_scan(_release(release_tool.root / "work" / "b" / "release", "secret-host.example 5550123456789012"), "notes") == []
    notices = _release(release_tool.root / "work" / "n" / "release", "nothing to see")  # Amr 2 Dec: the scan skips the license notices
    with zipfile.ZipFile(notices / "inspire-app.zip", "a") as archive:
        archive.writestr("frontend/dist/THIRD_PARTY_NOTICES.txt", "Copyright (c) 2015 A Author <a@secret-host.io>")
    assert release.leak_scan(notices, "notes") == []


def _blob(data):
    import base64
    return "module.exports = \"" + base64.b64encode(data).decode("ascii") + "\";\n"


def test_the_leak_scan_reads_the_text_inside_a_compressed_embedded_blob(release_tool):
    import random
    import zlib
    release = release_tool.load("rc_release")
    text = (random.Random(0).randbytes(8000).hex() + " leaky-word ").encode("utf-8")
    hits = release.leak_scan(_release(release_tool.root / "work" / "z" / "release", _blob(zlib.compress(text, 9))), "notes")
    assert len(hits) == 1 and "leaky-word" in hits[0] and "(decoded)" in hits[0]


def test_the_leak_scan_skips_letters_that_happen_to_appear_inside_binary_blob_bytes(release_tool):
    release = release_tool.load("rc_release")
    data = b"\x00\x01leaky-word\x00" + bytes(range(256)) * 40
    assert release.leak_scan(_release(release_tool.root / "work" / "y" / "release", _blob(data)), "notes") == []


def test_the_leak_scan_reads_a_compressed_json_payload_as_its_strings_not_its_escapes(release_tool):
    import base64
    import random
    import zlib
    release_tool.settings["extra_leak_pattern"] = r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"
    release = release_tool.load("rc_release")
    noise = random.Random(1).randbytes(8000).hex()
    image = base64.b64encode(b"\x89PNG\x00\x00leaky-word" + bytes(range(256)) * 40).decode("ascii")
    payload = {"files": {"server.py": "app = App()\n\n" + "@app.get(\"/\")\ndef index():\n    return 1\n", "noise.txt": noise},
               "binary": {"static/logo.png": image}}
    clean = zlib.compress(json.dumps(payload).encode("utf-8"), 9)
    assert release.leak_scan(_release(release_tool.root / "work" / "j" / "release", _blob(clean)), "notes") == []
    payload["files"]["notes.txt"] = "write to someone@example.com"
    leaky = zlib.compress(json.dumps(payload).encode("utf-8"), 9)
    hits = release.leak_scan(_release(release_tool.root / "work" / "k" / "release", _blob(leaky)), "notes")
    assert len(hits) == 1 and "someone@example.com" in hits[0]


@pytest.mark.parametrize("argv, message", [
    (["v1.4.0-rc.10", "app", "agent"], "is not vN.N.N-rc.N with single digits"),
    (["v1.4.0-rc.7", "app", "agent", "--compare-to", "v0.10.0"], "is not vN.N.N-rc.N with single digits"),
    (["v1.4.0-rc.7", "app", "agent", "--target", "abc123"], "is not a full commit SHA"),
    (["v1.4.0-rc.7", "app", "agent"], "only --skip-build runs without it"),
])
def test_rc_release_refuses_bad_arguments_before_doing_anything(release_tool, monkeypatch, argv, message):
    release = release_tool.load("rc_release")
    monkeypatch.setattr(sys, "argv", ["rc_release.py", *argv])
    with pytest.raises(SystemExit, match=message):
        release.main()


_ARGV = ["rc_release.py", "v1.4.0-rc.7", "app", "agent", "--assets", "assets", "--dry-run"]


def _stop_at_build(release, monkeypatch):
    built = []

    def build(args, work):
        built.append(work)
        raise RuntimeError("build reached")
    monkeypatch.setattr(release, "build", build)
    monkeypatch.setattr(sys, "argv", _ARGV)
    return built


def test_rc_release_stops_before_the_build_when_the_leak_scan_file_is_gone(release_tool, monkeypatch):
    release_tool.settings["leak_scan"] = str(release_tool.root / "gone" / "leak_scan.py")
    release = release_tool.load("rc_release")
    built = _stop_at_build(release, monkeypatch)
    with pytest.raises(SystemExit, match=r"names helper files that are not there: leak_scan .*gone/leak_scan\.py"):
        release.main()
    assert built == []


@pytest.mark.parametrize("command, named", [
    (["{python}", "{root}/gone/net_wait.py"], r"net_wait file .*gone/net_wait\.py"),
    (["no-such-python-here", "{root}/net_wait.py"], r"net_wait program no-such-python-here"),
    ("{root}/gone/net_wait.sh", r"net_wait program .*gone/net_wait\.sh"),
])
def test_rc_release_stops_before_the_build_when_the_net_wait_command_is_gone(release_tool, monkeypatch, command, named):
    (release_tool.root / "net_wait.py").write_text("print('up')\n", encoding="utf-8")
    fill = lambda part: part.format(python=sys.executable, root=release_tool.root)
    release_tool.settings["net_wait"] = fill(command) if isinstance(command, str) else [fill(p) for p in command]
    release = release_tool.load("rc_release")
    built = _stop_at_build(release, monkeypatch)
    with pytest.raises(SystemExit, match=named):
        release.main()
    assert built == []


def test_rc_release_names_every_missing_helper_at_once(release_tool, monkeypatch):
    release_tool.settings["leak_scan"] = str(release_tool.root / "gone" / "leak_scan.py")
    release_tool.settings["net_wait"] = [sys.executable, str(release_tool.root / "gone" / "net_wait.py")]
    release = release_tool.load("rc_release")
    _stop_at_build(release, monkeypatch)
    with pytest.raises(SystemExit) as stop:
        release.main()
    assert "leak_scan" in str(stop.value) and "net_wait file" in str(stop.value)


@pytest.mark.parametrize("net_wait", [None, ["{python}", "{root}/net_wait.py"], ["{python}", "-c", "print(1)"]])
def test_rc_release_goes_on_to_the_build_when_the_helpers_are_there(release_tool, monkeypatch, net_wait):
    (release_tool.root / "net_wait.py").write_text("print('up')\n", encoding="utf-8")
    if net_wait:
        release_tool.settings["net_wait"] = [p.format(python=sys.executable, root=release_tool.root) for p in net_wait]
    release = release_tool.load("rc_release")
    built = _stop_at_build(release, monkeypatch)
    with pytest.raises(RuntimeError, match="build reached"):
        release.main()
    assert len(built) == 1


def test_rc_install_stops_at_the_start_when_the_net_wait_script_is_gone(release_tool, monkeypatch):
    release_tool.settings["net_wait"] = [sys.executable, str(release_tool.root / "gone" / "net_wait.py")]
    install = release_tool.load("rc_install")
    monkeypatch.setattr(sys, "argv", ["rc_install.py", "v1.4.0-rc.7", "verify"])
    with pytest.raises(SystemExit, match=r"net_wait file .*gone/net_wait\.py"):
        install.main()
    release_tool.settings["net_wait"] = [sys.executable, "-c", "print(1)"]
    install = release_tool.load("rc_install")
    with pytest.raises(SystemExit, match="holds no built release"):
        install.main()


def _snapshot(grants, paths):
    return {"apps": {}, "lakebase": {}, "folders": {"/Shared/kept": [[p, "FILE", 1, 0, 0] for p in paths]}, "trees": {},
            "acl": {}, "grants": {"catalog:kept_cat": grants}, "own_sp": ["sp-scratch", "scratch-app SP"]}


def _diff(release_tool, tmp_path, before, after, capsys):
    isolation = release_tool.load("isolation")
    (tmp_path / "b.json").write_text(json.dumps(before))
    (tmp_path / "a.json").write_text(json.dumps(after))
    code = isolation.diff(str(tmp_path / "b.json"), str(tmp_path / "a.json"))
    return code, capsys.readouterr().out


def test_isolation_flags_a_removed_grant_on_a_watched_catalog(release_tool, tmp_path, capsys):
    code, out = _diff(release_tool, tmp_path, _snapshot([["a-team", "USE CATALOG", "CATALOG", "kept_cat"]], []), _snapshot([], []), capsys)
    assert code == 1 and "CHANGED grants.catalog:kept_cat: removed" in out


def test_isolation_allows_a_grant_to_the_scratch_apps_own_principal_only(release_tool, tmp_path, capsys):
    code, out = _diff(release_tool, tmp_path, _snapshot([], []), _snapshot([["sp-scratch", "USE CATALOG", "CATALOG", "kept_cat"]], []), capsys)
    assert code == 0 and "ALLOWED grants.catalog:kept_cat: added" in out
    code, out = _diff(release_tool, tmp_path, _snapshot([], []), _snapshot([["a-stranger", "USE CATALOG", "CATALOG", "kept_cat"]], []), capsys)
    assert code == 1 and "CHANGED grants.catalog:kept_cat: added" in out


def test_isolation_allows_the_lanes_own_workspace_folder_even_when_own_paths_does_not_list_it(release_tool, tmp_path, capsys):
    release_tool.settings["workspace_folder"] = "release_check_folder"
    code, out = _diff(release_tool, tmp_path, _snapshot([], ["/Shared/kept/x"]),
                      _snapshot([], ["/Shared/kept/x", "/Shared/release_check_folder/v1.5.3-rc.2-cust/a"]), capsys)
    assert code == 0
    assert "ALLOWED folders./Shared/kept: added /Shared/release_check_folder/v1.5.3-rc.2-cust/a" in out
    assert "NOT MINE" not in out


def test_isolation_counts_new_paths_under_the_own_paths_setting_as_allowed(release_tool, tmp_path, capsys):
    code, out = _diff(release_tool, tmp_path, _snapshot([], ["/Shared/kept/x"]),
                      _snapshot([], ["/Shared/kept/x", "/Shared/kept/assets/v9.9.9/a", "/Shared/kept/scratch-app/b", "/Shared/kept/other"]), capsys)
    assert code == 0
    assert "ALLOWED folders./Shared/kept: added /Shared/kept/assets/v9.9.9/a" in out
    assert "ALLOWED folders./Shared/kept: added /Shared/kept/scratch-app/b" in out
    assert "NOT MINE folders./Shared/kept: added /Shared/kept/other" in out
    code, out = _diff(release_tool, tmp_path, _snapshot([], ["/Shared/kept/x"]), _snapshot([], []), capsys)
    assert code == 1 and "removed /Shared/kept/x" in out


def _kinds_rc(release_tool, *args):
    env = {**os.environ, "INSPIRE_RC_SETTINGS": str(release_tool.path), "INSPIRE_RC_PYTHON": sys.executable}
    release_tool.write()
    return subprocess.run(["bash", os.path.join(release_tool.release, "kinds_rc.sh"), *args], capture_output=True, text=True, env=env, timeout=60)


def test_kinds_rc_parses(release_tool):
    assert subprocess.run(["bash", "-n", os.path.join(release_tool.release, "kinds_rc.sh")]).returncode == 0


@pytest.mark.parametrize("args, message", [
    ([], "usage:"),
    (["abc", "v1.4.0-rc.10"], "is not vN.N.N-rc.N with single digits"),
    (["abc", "v1.4.0"], "is not vN.N.N-rc.N with single digits"),
    (["abc", "v1.4.0-rc.7", "--publish"], "unknown flag --publish"),
])
def test_kinds_rc_refuses_bad_arguments_before_any_git_or_network_step(release_tool, args, message):
    done = _kinds_rc(release_tool, *args)
    assert done.returncode == 1 and message in done.stderr and "==== 1." not in done.stdout


def test_kinds_rc_refuses_a_protected_scratch_app(release_tool):
    release_tool.settings["scratch_app"] = "kept-app-2"
    done = _kinds_rc(release_tool, "abc", "v1.4.0-rc.7")
    assert done.returncode == 1 and "kept-app-2 is protected" in done.stderr and "==== 1." not in done.stdout


def test_kinds_rc_stops_when_a_setting_is_missing(release_tool):
    del release_tool.settings["latest_tag"]
    done = _kinds_rc(release_tool, "abc", "v1.4.0-rc.7")
    assert done.returncode != 0 and "has no latest_tag" in done.stderr


def test_kinds_rc_checks_latest_against_the_latest_tag_setting(release_tool):
    text = open(os.path.join(release_tool.release, "kinds_rc.sh"), encoding="utf-8").read()
    assert 'LATEST=$(setting latest_tag)' in text
    assert '[ "${loc##*/}" = "$LATEST" ] && [ "$LATEST" != "$TAG" ] || fail' in text


def test_kinds_rc_takes_the_draft_id_from_the_create_reply_not_from_a_later_listing(release_tool):
    text = open(os.path.join(release_tool.release, "kinds_rc.sh"), encoding="utf-8").read()
    assert 'ID=$(gh api -X POST "repos/$REPO/releases"' in text and "-F draft=true -F prerelease=true -f make_latest=false --jq .id)" in text
    assert "gh release create \"$TAG\" --repo \"$REPO\" --draft" not in text
    assert text.count("ID=$(draft_id)") == 1


def _verify_stage(release_tool, monkeypatch, run_result, defaults):
    install = release_tool.load("rc_install")
    work = install.W40 / "v0.0.1-rc.1"
    (work / "release").mkdir(parents=True)
    (work / "release" / "manifest.json").write_text("{}", encoding="utf-8")
    (install.W40 / "v0.0.1-rc.1_install.json").write_text(json.dumps({"run_id": 7, "folder": "/Users/<user>/rc_tests/x"}),
                                                           encoding="utf-8")
    me = types.SimpleNamespace(user_name="me")
    monkeypatch.setattr(install, "WorkspaceClient", lambda config: types.SimpleNamespace(
        current_user=types.SimpleNamespace(me=lambda: me), jobs=types.SimpleNamespace(get_run=None), apps=types.SimpleNamespace(get=lambda name: types.SimpleNamespace(name=name))), raising=False)
    monkeypatch.setattr(install.rc_settings, "require_tools", lambda *a, **k: None)
    state = types.SimpleNamespace(result_state=types.SimpleNamespace(value=run_result) if run_result else None)
    monkeypatch.setattr(install, "retried", lambda call, run_id: types.SimpleNamespace(state=state, start_time=0, end_time=37000))
    monkeypatch.setattr(install, "output_text", lambda w, run: "installer output")
    monkeypatch.setattr(install, "verify", lambda *a: {"envSkipsSetupWizard": defaults})
    monkeypatch.setattr(sys, "argv", ["rc_install.py", "v0.0.1-rc.1", "verify", "--app", "scratch-app"])
    return install


@pytest.mark.parametrize("run_result, defaults, named", [
    ("FAILED", True, "the installer job 7 ended FAILED"),
    (None, True, "the installer job 7 ended None"),
    ("SUCCESS", False, "envSkipsSetupWizard False"),
    ("SUCCESS", None, "envSkipsSetupWizard None"),
])
def test_an_install_that_failed_exits_non_zero_and_names_why(release_tool, monkeypatch, run_result, defaults, named):
    install = _verify_stage(release_tool, monkeypatch, run_result, defaults)
    with pytest.raises(SystemExit) as stop:
        install.main()
    assert named in str(stop.value.code)
    assert json.loads((install.W40 / "v0.0.1-rc.1_verify.json").read_text(encoding="utf-8"))["result"] == run_result


def test_an_install_that_worked_and_skips_the_wizard_exits_zero(release_tool, monkeypatch):
    install = _verify_stage(release_tool, monkeypatch, "SUCCESS", True)
    install.main()
    assert install.install_failures({"result": "SUCCESS", "envSkipsSetupWizard": True}) == []


def test_no_release_tool_hardcodes_a_check_count(release_tool):
    count = re.compile(r"\b[0-9]+ of [0-9]+ (checks|files)\b")
    found = {}
    for name in _tool_files(release_tool.release) + ["../../installer/release.py"]:
        text = open(os.path.join(release_tool.release, name), encoding="utf-8").read()
        if count.search(text):
            found[name] = count.findall(text)
    assert found == {}


@pytest.mark.parametrize("text, verdict", [
    ("release check https://x/download/v1.4.0-rc.7: 8 of 8 checks OK, 0 failures\n", True),
    ("release check https://x/download/v1.4.0-rc.7: 7 of 7 checks OK, 0 failures\n", True),
    ("release check https://x/download/v1.4.0-rc.7: 7 of 8 checks OK, 1 failures\n", False),
    ("release check https://x/download/v1.4.0-rc.7: 8 of 8 checks OK, 2 failures\n", False),
    ("release check https://x/download/v1.4.0-rc.7: 0 of 0 checks OK, 0 failures\n", False),
    ("8 of 8 checks OK, 0 failures\n", False),
    ("", False),
    ("release check x: 8 of 8 checks OK, 0 failures\nrelease check x: 7 of 8 checks OK, 1 failures\n", False),
    ("release check x: 7 of 8 checks OK, 1 failures\nrelease check x: 8 of 8 checks OK, 0 failures\n", True),
])
def test_the_publish_log_verdict_reads_the_n_of_n_checks_ok_shape(release_tool, text, verdict):
    release = release_tool.load("rc_release")
    assert release.check_verdict(text) is verdict


def _fake_tools(root):
    """Stub gh, git, curl and the Python the wrapper calls, so kinds_rc.sh runs every step without the network."""
    bin_dir = root / "bin"
    bin_dir.mkdir()
    py = sys.executable
    scripts = {
        "git": f'''#!{py}
import json, os, sys, tarfile
args = sys.argv[1:]
with open(os.environ["FAKE_LOG"], "a") as log:
    log.write(json.dumps(["git", args]) + "\\n")
args = args[2:] if args[:1] == ["-C"] else args
if args[:1] == ["archive"]:
    with tarfile.open(fileobj=sys.stdout.buffer, mode="w|"):
        pass
elif args[:1] == ["rev-parse"]:
    print(sys.argv[0] and {SHA!r})
''',
        "gh": f'''#!{py}
import sys
args = sys.argv[1:]
if args[:2] == ["auth", "token"]:
    print("token")
elif args[:2] == ["release", "view"]:
    sys.exit(1)
elif args[:1] == ["api"] and "user" in args:
    print("amralieg")
elif args[:1] == ["api"] and any("git/ref/tags" in a for a in args):
    print({SHA!r})
''',
        "curl": f'''#!{py}
import os, sys
if "-w" in sys.argv:
    print(os.environ["FAKE_LATEST_URL"])
''',
        "fake_python": f'''#!{py}
import json, io, os, pathlib, sys, tarfile
REAL = {py!r}
args = sys.argv[1:]
if args[:1] == ["-"]:
    sys.exit(0)
if args[:1] == ["-c"] or pathlib.Path(args[0]).name == "rc_settings.py":
    os.execv(REAL, [REAL, *args])
name = pathlib.Path(args[0]).name
with open(os.environ["FAKE_LOG"], "a") as log:
    log.write(json.dumps([name, args]) + "\\n")
if name == "build_assets.py":
    out = pathlib.Path(args[args.index("--out") + 1])
    out.mkdir(parents=True, exist_ok=True)
    with tarfile.open(out / "inspire-assets.tar", "w") as tar:
        info = tarfile.TarInfo("asset.txt")
        info.size = 5
        tar.addfile(info, io.BytesIO(b"asset"))
if name == "rc_release.py":
    if "--dry-run" in args:
        release = pathlib.Path(os.environ["FAKE_WORK"]) / args[args.index("--work") + 1] / "release"
        release.mkdir(parents=True, exist_ok=True)
        for file in ("inspire_installer.py", "manifest.json", "inspire-app.zip", "inspire-assets.tar"):
            (release / file).write_text("x")
        print("leak scan: clean")
    if "--skip-build" in args:
        print(os.environ["FAKE_CHECK_LINE"])
if name == "rc_install.py" and not os.environ.get("FAKE_INSTALL_QUIET"):
    print("[12:00:00Z] installer stub: installed")
''',
    }
    for name, body in scripts.items():
        path = bin_dir / name
        path.write_text(body, encoding="utf-8")
        path.chmod(0o755)
    return bin_dir


SHA = "1" * 40
LATEST_URL = "https://github.com/amralieg/inspire/releases/tag/v0.0.1"


def _full_run(release_tool, tmp_path, check_line, *extra, quiet_install=False):
    bin_dir = _fake_tools(tmp_path)
    (tmp_path / "probe.json").write_text("{}", encoding="utf-8")
    log = tmp_path / "calls.log"
    tag = "v1.4.0-rc.7"
    env = {**os.environ, "INSPIRE_RC_SETTINGS": str(release_tool.path), "INSPIRE_RC_PYTHON": str(bin_dir / "fake_python"),
           "PATH": f"{bin_dir}{os.pathsep}{os.environ['PATH']}", "FAKE_LOG": str(log), "FAKE_WORK": release_tool.settings["work"],
           "FAKE_CHECK_LINE": "release check " + check_line.format(url=f"https://github.com/amralieg/inspire/releases/download/{tag}"),
           "FAKE_LATEST_URL": LATEST_URL, "INSPIRE_ASSETS_PYPI": "https://example.invalid/simple", "LABEL": "test",
           "FAKE_INSTALL_QUIET": "1" if quiet_install else ""}
    env.pop("COMPARE_TO", None)
    release_tool.write()
    done = subprocess.run(["bash", os.path.join(release_tool.release, "kinds_rc.sh"), "abc", tag, "full", *extra],
                          capture_output=True, text=True, env=env, timeout=120)
    calls = [json.loads(line) for line in log.read_text().splitlines()] if log.exists() else []
    return done, [args for name, args in calls if name == "rc_install.py"]


def test_a_full_run_installs_the_customer_way_by_default_with_online_and_no_tag_links(release_tool, tmp_path):
    done, installs = _full_run(release_tool, tmp_path, "{url}: 8 of 8 checks OK, 0 failures")
    assert done.returncode == 0, done.stderr
    assert len(installs) == 1
    assert "--online" in installs[0] and "--tag-links" not in installs[0]
    assert "==== 7." in done.stdout and "done in" in done.stdout


def test_a_full_run_passes_tag_links_only_when_asked_for_explicitly(release_tool, tmp_path):
    done, installs = _full_run(release_tool, tmp_path, "{url}: 8 of 8 checks OK, 0 failures", "--tag-links")
    assert done.returncode == 0, done.stderr
    assert "--online" in installs[0] and "--tag-links" in installs[0]


def test_an_installer_that_prints_no_summary_line_does_not_stop_the_run_silently(release_tool, tmp_path):
    done, installs = _full_run(release_tool, tmp_path, "{url}: 8 of 8 checks OK, 0 failures", quiet_install=True)
    assert len(installs) == 1
    assert "==== 8." in done.stdout and "STOPPED" not in done.stderr


def _git_refs(tmp_path):
    calls = [json.loads(line) for line in (tmp_path / "calls.log").read_text().splitlines()]
    return [arg for name, args in calls if name == "git" for arg in args]


def test_the_build_sha_must_be_an_ancestor_of_release_ref_when_it_names_one(release_tool, tmp_path):
    release_tool.settings["release_ref"] = "rc2/int"
    done, _ = _full_run(release_tool, tmp_path, "{url}: 8 of 8 checks OK, 0 failures")
    assert done.returncode == 0, done.stderr
    assert "rc2/int^{commit}" in _git_refs(tmp_path)
    assert not any(arg.startswith("origin/feat/test") for arg in _git_refs(tmp_path))


def test_the_build_sha_is_checked_against_origin_branch_when_no_release_ref_is_set(release_tool, tmp_path):
    done, _ = _full_run(release_tool, tmp_path, "{url}: 8 of 8 checks OK, 0 failures")
    assert done.returncode == 0, done.stderr
    assert "origin/feat/test^{commit}" in _git_refs(tmp_path)


def test_a_publish_log_with_an_incomplete_check_stops_the_run_before_the_install(release_tool, tmp_path):
    done, installs = _full_run(release_tool, tmp_path, "{url}: 7 of 8 checks OK, 1 failures")
    assert done.returncode != 0 and "the release check did not report every check OK" in done.stderr
    assert installs == []


@pytest.mark.parametrize("args, message", [
    (["--dry-run", "--tag-links"], "--tag-links only applies to a full run"),
    (["--publish-only", "--tag-links"], "--tag-links only applies to a full run"),
    (["--tag-links", "--tag-links"], "unknown flag --tag-links"),
    (["--publish-only", "--tag-links", "extra"], "too many arguments"),
])
def test_kinds_rc_refuses_a_misplaced_tag_links_flag_before_any_step(release_tool, args, message):
    done = _kinds_rc(release_tool, "abc", "v1.4.0-rc.7", *args)
    assert done.returncode == 1 and message in done.stderr and "==== 1." not in done.stdout


def test_t61401_work_folders_share_one_cached_copy_of_each_asset(release_tool, monkeypatch):
    """REQ-614: work folders do not store assets locally per folder"""
    import hashlib
    import importlib.util
    spec = importlib.util.spec_from_file_location("build_assets_t614", os.path.join(release_tool.release, "build_assets.py"))
    assets = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(assets)
    data = b"cli-zip-bytes" * 1000
    sha = hashlib.sha256(data).hexdigest()
    downloads = []
    monkeypatch.setattr(assets, "_download", lambda url, accept="": downloads.append(url) or data)
    cache = release_tool.root / "cache"
    cache.mkdir()
    monkeypatch.setattr(assets, "CACHE", [str(cache)])
    for _ in range(2):
        assert assets.fetch("https://example.test/cli.zip", sha=sha) == data
    assert len(downloads) == 1
    release = release_tool.load("rc_release")
    inodes = set()
    for name in ("a", "b"):
        src = release_tool.root / f"assets_{name}"
        src.mkdir()
        (src / "cli.zip").write_bytes(data)
        release.copy_assets(src, release_tool.root / f"work_{name}")
        inodes.add(os.stat(release_tool.root / f"work_{name}" / "cli.zip").st_ino)
    assert inodes == {os.stat(cache / sha).st_ino}


def test_t61402_a_dry_run_keeps_a_out_and_report_and_drops_b_and_the_scratch(release_tool):
    """REQ-614: a dry run drops its scratch"""
    release = release_tool.load("rc_release")
    work = release_tool.root / "work"
    for name in ("v1.6.2-rc.6-dry", "v1.6.2-rc.6-dry-a", "v1.6.2-rc.6-dry-b", "v1.6.2-rc.6-dry_out", "v1.6.2-rc.6-other-b"):
        (work / name).mkdir(parents=True)
        (work / name / "f").write_text("x", encoding="utf-8")
    (work / "v1.6.2-rc.6-dry_report.json").write_text("{}", encoding="utf-8")
    release.prune_dry("v1.6.2-rc.6-dry")
    assert not (work / "v1.6.2-rc.6-dry-b").exists() and not (work / "v1.6.2-rc.6-dry").exists()
    for kept in ("v1.6.2-rc.6-dry-a", "v1.6.2-rc.6-dry_out", "v1.6.2-rc.6-dry_report.json", "v1.6.2-rc.6-other-b"):
        assert (work / kept).exists(), kept
    with pytest.raises(SystemExit):
        release.prune_dry("v1.6.2-rc.6")


def _third_party_lines():
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "release", "reviewed_leak_lines.json")
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def test_the_reviewed_third_party_lines_pass_the_scan_and_a_planted_private_name_still_fails(release_tool):
    release_tool.settings["extra_leak_pattern"] = r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"
    lines = _third_party_lines()
    assert len(lines) == len(set(lines)) and all(line.strip() for line in lines)
    assert "reviewed_leak_lines" not in release_tool.settings  # the reviewed file in the repo is read by the scan itself
    release = release_tool.load("rc_release")
    listed = _release(release_tool.root / "work" / "r1" / "release", "\n".join(lines))
    assert release.leak_scan(listed, "notes") == []
    planted = _release(release_tool.root / "work" / "r2" / "release", "write to someone@secret-host.io today")
    hits = release.leak_scan(planted, "notes")
    assert len(hits) == 1 and "someone@secret-host.io" in hits[0]


@pytest.mark.parametrize("tag, accepted", [("v1.6.2-rc.9", True), ("v1.6.2-rc.1", True), ("v1.6.2-rc.10", False), ("v1.6.2-rc.12", False),
                                           ("v1.6.2-rc.", False), ("v1.6.2-rc.x", False), ("v1.6.2", False)])
def test_req1574_kinds_rc_takes_single_digit_rc_tags_only(release_tool, tag, accepted):
    line = next(l for l in open(os.path.join(release_tool.release, "kinds_rc.sh"), encoding="utf-8") if l.startswith('[[ "$TAG" =~'))
    run = subprocess.run(["bash", "-c", f'TAG={tag}; fail() {{ exit 7; }}; {line}'], capture_output=True, text=True)
    assert (run.returncode == 0) == accepted, (tag, run.returncode)


@pytest.mark.parametrize("tag, accepted", [("v1.6.2-rc.9", True), ("v1.6.2-rc.10", False), ("v1.6.2-rc.12", False), ("v1.6.2", False)])
def test_req1574_rc_install_names_a_default_app_for_single_digit_rc_tags_only(release_tool, tag, accepted):
    install = release_tool.load("rc_install")
    if accepted:
        assert install.default_app(tag) == install.SCRATCH_APP
    else:
        with pytest.raises(SystemExit, match="not a release candidate tag"):
            install.default_app(tag)
