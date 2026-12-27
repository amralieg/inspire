import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import dev_green_gate  # noqa: E402


ALL_OK = {s: 0 for s in dev_green_gate.REQUIRED}
RUNS = {s: ["1"] for s in dev_green_gate.REQUIRED}


def _repo(tmp_path):
    import subprocess

    repo = tmp_path / "repo"
    repo.mkdir()
    for args in (["init", "-q"], ["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", "x"]):
        subprocess.run(["git", "-C", str(repo)] + args, check=True)
    return repo


def test_failing_suites_named_and_all_green_passes():
    assert dev_green_gate.reds({"backend": 1, "shell": 0, "frontend": 2}) == ["backend", "frontend"]
    assert dev_green_gate.reds({"backend": 0, "shell": 0}) == []


def test_premerge_check_runs_the_gate_and_gate_exit_codes(tmp_path):
    import json
    import subprocess

    script = pathlib.Path(dev_green_gate.__file__).parent
    lines = (script / "premerge-check.sh").read_text(encoding="utf-8").splitlines()
    assert any("scripts/dev_green_gate.py" in ln for ln in lines if not ln.lstrip().startswith("#"))
    repo = _repo(tmp_path)
    sha = dev_green_gate.git(str(repo), "rev-parse", "HEAD")
    red, green = tmp_path / "red.json", tmp_path / "green.json"
    dev_green_gate.write_results(str(red), sha, dict(ALL_OK, backend=1), RUNS)
    dev_green_gate.write_results(str(green), sha, ALL_OK, RUNS)
    run = lambda p: subprocess.run([sys.executable, str(script / "dev_green_gate.py"), str(p), str(repo)], stdout=subprocess.DEVNULL).returncode
    assert (run(red), run(green)) == (1, 0)


def test_hand_written_flat_json_and_a_stale_sha_and_a_missing_file_fail_the_gate(tmp_path):
    import json
    import subprocess

    repo = _repo(tmp_path)
    sha = dev_green_gate.git(str(repo), "rev-parse", "HEAD")
    script = pathlib.Path(dev_green_gate.__file__)
    run = lambda p: subprocess.run([sys.executable, str(script), str(p), str(repo)], stdout=subprocess.DEVNULL).returncode
    flat, stale, partial = tmp_path / "flat.json", tmp_path / "stale.json", tmp_path / "partial.json"
    flat.write_text(json.dumps({"backend": 0}))
    dev_green_gate.write_results(str(stale), "0" * 40, ALL_OK, RUNS)
    dev_green_gate.write_results(str(partial), sha, {"backend": 0}, {"backend": ["1"]})
    assert [run(flat), run(stale), run(partial), run(tmp_path / "absent.json")] == [1, 1, 1, 1]


def test_gate_writes_the_results_file_the_premerge_gate_accepts(tmp_path, monkeypatch):
    import test_serverless_ci as t

    sha = t.SHA
    monkeypatch.setattr(dev_green_gate, "REQUIRED", ("py", "backend"))
    out = tmp_path / "r.json"
    run = lambda apis: t.ci.gate(sha, ".", ["my-aws", "my-uae"], ["py", "backend"], apis, poll=0, out=lambda _l: None, results=str(out))
    check = lambda: dev_green_gate.problems(__import__("json").load(open(out)), sha)
    assert run({p: t.GateApi() for p in ("my-aws", "my-uae")}) == 0 and check() == []
    assert run({p: t.GateApi("FAILED") for p in ("my-aws", "my-uae")}) == 1 and check() == ["dev red: backend, py"]


def test_premerge_check_does_not_abort_on_an_unset_variable():
    text = (pathlib.Path(dev_green_gate.__file__).parent / "premerge-check.sh").read_text(encoding="utf-8")
    assert "DEV_GREEN_RESULTS:?" not in text


def test_strict_gate_names_a_missing_or_red_frontend_shard(tmp_path):
    import subprocess

    repo = _repo(tmp_path)
    sha = dev_green_gate.git(str(repo), "rev-parse", "HEAD")
    script = pathlib.Path(dev_green_gate.__file__)
    full = {"py": {"%d/4" % i: 0 for i in range(1, 5)}, "backend": {"1/1": 0}, "shell": {"1/1": 0}, "frontend": {"%d/47" % i: 0 for i in range(1, 48)}}
    missing = dict(full, frontend={k: v for k, v in full["frontend"].items() if k != "13/47"})
    red = dict(full, frontend=dict(full["frontend"], **{"5/47": 1}))
    files = {}
    for name, shards in (("full", full), ("missing", missing), ("red", red), ("none", None)):
        files[name] = tmp_path / (name + ".json")
        dev_green_gate.write_results(str(files[name]), sha, ALL_OK, RUNS, shards)
    run = lambda n: subprocess.run([sys.executable, str(script), "--require-shards", str(files[n]), str(repo)], stdout=subprocess.PIPE, text=True)
    assert [run(n).returncode for n in ("full", "missing", "red", "none")] == [0, 1, 1, 1]
    assert "suite frontend shard 13/47 has no result" in run("missing").stdout
    assert "suite frontend shard 5/47 red" in run("red").stdout
    text = (script.parent / "premerge-check.sh").read_text(encoding="utf-8")
    assert "dev_green_gate.py --require-shards" in text
