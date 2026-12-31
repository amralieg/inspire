import importlib.util
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)
HEAD = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()[:12]


def test_must_fail_already_done_without_sha_and_test_count():
    assert rc.check("req1163", "REQ-022 ALREADY-DONE on dev") == ["missing the fix sha", "missing the passing test count"]


def test_must_fail_already_done_with_sha_off_the_branch():
    assert any("not an ancestor" in v for v in rc.check("req1163", "ALREADY-DONE c0ffee12, 38 passed", ref="HEAD", repo=str(ROOT)))


def test_must_keep_already_done_with_ancestor_sha_and_count():
    assert rc.check("req1163", "ALREADY-DONE at %s, 38 passed" % HEAD, ref="HEAD", repo=str(ROOT)) == []


def test_must_accept_sha_prefix_of_twelve_digits():
    assert rc.check("req1163", "ALREADY-DONE at 123456789012, 38 passed") == []
