import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import dev_green_gate  # noqa: E402


def test_failing_suites_named_and_all_green_passes():
    assert dev_green_gate.reds({"backend": 1, "shell": 0, "frontend": 2}) == ["backend", "frontend"]
    assert dev_green_gate.reds({"backend": 0, "shell": 0}) == []


def test_premerge_check_runs_the_gate_and_gate_exit_codes(tmp_path):
    import json
    import subprocess

    script = pathlib.Path(dev_green_gate.__file__).parent
    lines = (script / "premerge-check.sh").read_text(encoding="utf-8").splitlines()
    assert any("scripts/dev_green_gate.py" in ln for ln in lines if not ln.lstrip().startswith("#"))
    red, green = tmp_path / "red.json", tmp_path / "green.json"
    red.write_text(json.dumps({"backend": 1}))
    green.write_text(json.dumps({"backend": 0}))
    run = lambda p: subprocess.run([sys.executable, str(script / "dev_green_gate.py"), str(p)]).returncode
    assert (run(red), run(green)) == (1, 0)
