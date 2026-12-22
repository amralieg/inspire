import importlib.util
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)
HEAD = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()[:12]


def test_must_fail_walk_pass_without_build_url_viewports():
    assert rc.check("req1304", "walk616h DONE: About tooltip PASS") == ["missing the build", "missing the URL", "missing both viewports"]


def test_must_keep_walk_pass_with_evidence():
    assert rc.check("req1304", "DONE PASS build rc2 https://app.example/x at 1440x900 and 1280x800") == []
