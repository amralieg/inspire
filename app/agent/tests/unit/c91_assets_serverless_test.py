import hashlib
import importlib.util
import io
import os
import subprocess
import tarfile

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def _mod():
    spec = importlib.util.spec_from_file_location("assets_serverless", os.path.join(ROOT, "release", "build_assets_serverless.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _tar(members):
    out = io.BytesIO()
    with tarfile.open(fileobj=out, mode="w") as tar:
        for name, body in members.items():
            info = tarfile.TarInfo(name)
            info.size = len(body)
            tar.addfile(info, io.BytesIO(body))
    return out.getvalue()


def test_the_notebook_the_job_runs_is_valid_python_and_splits_into_parts():
    import ast
    mod = _mod()
    ast.parse(mod.NOTEBOOK)
    assert f"PART = {mod.PART_BYTES}" in mod.NOTEBOOK


def test_the_source_comes_from_git_and_holds_what_the_build_reads(tmp_path):
    repo = tmp_path / "r"
    for rel in ("app/agent/release/build_assets.py", "app/agent/tests/big.py", "app/installer/release.py", "LICENSE", "inspire_installer.py",
                "app/frontend/src/lib/docgen/fonts/a.woff", "app/shared/s.json", "app/backend/lib/fxAverages.json"):
        (repo / rel).parent.mkdir(parents=True, exist_ok=True)
        (repo / rel).write_text("x")
    run = lambda *a: subprocess.run(["git", "-C", str(repo), *a], check=True, capture_output=True)
    run("init", "-q")
    run("add", "-A")
    run("-c", "user.email=a@b", "-c", "user.name=a", "commit", "-qm", "x")
    (repo / "app/agent/release/untracked.py").write_text("y")
    data = _mod().source_archive("HEAD", str(repo))
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tar:
        names = set(tar.getnames())
    assert "app/agent/release/build_assets.py" in names and "app/frontend/src/lib/docgen/fonts/a.woff" in names
    assert "app/agent/tests/big.py" not in names and "app/agent/release/untracked.py" not in names


def test_parts_join_only_when_count_size_and_sha_match_and_unpack_to_an_assets_folder(tmp_path):
    mod = _mod()
    data = _tar({"manifest.json": b"{}", "wheel/a.whl": b"abc"})
    parts = [data[i:i + 700] for i in range(0, len(data), 700)]
    want = {"parts": len(parts), "size": len(data), "sha256": hashlib.sha256(data).hexdigest()}
    assert mod.join_parts(parts, want) == data
    assert "manifest.json" in mod.unpack(data, str(tmp_path / "out"))
    with pytest.raises(SystemExit):
        mod.join_parts(parts[:-1], want)
    with pytest.raises(SystemExit):
        mod.join_parts([bytes([parts[0][0] ^ 1]) + parts[0][1:]] + parts[1:], want)
    with pytest.raises(SystemExit):
        mod.unpack(_tar({"x": b"1"}), str(tmp_path / "nomanifest"))


def test_the_job_runs_on_the_notebook_pinned_serverless_environment():
    spec = _mod().job_spec("/Users/u/f", "/Users/u/f/build", "5")
    assert spec["environments"][0]["spec"]["environment_version"] == "5"
    assert spec["tasks"][0]["notebook_task"]["base_parameters"] == {"folder": "/Users/u/f"}


def test_every_file_the_notebook_pins_is_in_the_uploaded_source():
    spec = importlib.util.spec_from_file_location("inspire_assets_build", os.path.join(ROOT, "release", "build_assets.py"))
    build = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(build)
    wanted = [os.path.relpath(os.path.normpath(os.path.join(ROOT, p["repo"])), os.path.dirname(os.path.dirname(ROOT)))
              for p in build.notebook_pins()["INSPIRE_NOTEBOOK_ASSETS"].values()]
    covered = [s for s in _mod().SOURCE_PATHS if not s.startswith(":")]
    missing = [w for w in wanted if not any(w == c or w.startswith(c.rstrip("/") + "/") for c in covered)]
    assert not missing, missing


def test_fetch_downloads_every_part_byte_exact_through_a_file_not_stdout(tmp_path, monkeypatch):
    module = _mod()
    tar = _tar({"manifest.json": b"{}", "blob.bin": bytes(range(256)) * 40})
    size = len(tar) // 2 + 1
    parts = [tar[:size], tar[size:]]
    want = {"parts": 2, "size": len(tar), "sha256": hashlib.sha256(tar).hexdigest()}
    calls = []

    def fake_run(command, capture_output=True, input=None, **_):
        args = command[1:-2]
        calls.append(args)
        if args[:2] == ["jobs", "get-run"]:
            out = b'{"state": {"result_state": "SUCCESS"}, "tasks": [{"run_id": 7}]}'
        elif args[:2] == ["jobs", "get-run-output"]:
            out = ('{"notebook_output": {"result": %s}}' % module.json.dumps(module.json.dumps(want))).encode()
        elif args[:2] == ["workspace", "export"]:
            body = parts[int(args[2][-3:]) - 1]
            if "--file" in args:
                with open(args[args.index("--file") + 1], "wb") as handle:
                    handle.write(body)
                out = b""
            else:
                out = body.decode("utf-8", "replace").encode()
        else:
            out = b""
        return subprocess.CompletedProcess(command, 0, out, b"")

    monkeypatch.setattr(module.subprocess, "run", fake_run)
    module.fetch("p", 1, "/Users/x/f", str(tmp_path / "assets"))
    assert (tmp_path / "assets" / "blob.bin").read_bytes() == bytes(range(256)) * 40
    assert any(a[:2] == ["workspace", "export"] and "--file" in a for a in calls)
