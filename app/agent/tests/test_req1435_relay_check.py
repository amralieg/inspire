import importlib.util
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)
HEAD = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()[:12]


def test_must_fail_report_without_the_required_lines():
    assert rc.check("req1435", "B01 Build MVP blocked by Discover still in Live Preview") != []


def test_must_keep_report_with_every_required_line():
    assert rc.check("req1435", "B01 blocked by Discover still in Live Preview; rerun walkchip_build when runs 123456 end; D-33 cleanup after") == []
