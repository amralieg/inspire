"""REQ-317 / REQ-333: the files that failed on a venv without the CI deps must collect cleanly and the CI runner must install them."""
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / "app" / "scripts"))
UNIT = ROOT / "app" / "agent" / "tests" / "unit"
NAMES = ("v142_scd", "v142_merge", "v142_look", "v130_genie_run_controls", "v120_elite_verification", "v130_frozen_pool_gate")


def test_req317_runner_installs_sqlglot():
    from serverless_ci_runner import PIP_DEPS
    assert any(d.startswith("sqlglot") for d in PIP_DEPS)


def test_req317_named_files_collect():
    files = sorted(str(p) for n in NAMES for p in UNIT.glob(n + "*_test.py"))
    assert files, "named files not found"
    r = subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider", "--collect-only"] + files,
                       cwd=str(ROOT), capture_output=True, text=True, timeout=300)
    assert r.returncode == 0, r.stdout[-1500:] + r.stderr[-500:]


def test_req317_collect_guard_fails_on_missing_import(tmp_path):
    """must-fail case: a file importing a missing module makes collection fail."""
    bad = tmp_path / "bad_test.py"
    bad.write_text("import no_such_module_req317\n")
    r = subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider", "--collect-only", str(bad)],
                       capture_output=True, text=True, timeout=120)
    assert r.returncode != 0
