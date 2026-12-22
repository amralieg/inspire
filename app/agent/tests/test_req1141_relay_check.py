import importlib.util
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)
HEAD = subprocess.run(["git", "-C", str(ROOT), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()[:12]


def test_must_fail_no_code_change_claim_without_sha_or_branch():
    assert rc.check("req1141", "DONE (no code change needed), already fixed") == ["missing the fix sha", "missing the branch it is on"]


def test_must_fail_sha_not_on_the_branch():
    assert any("not an ancestor" in v for v in rc.check("req1141", "no code change needed, fix deadbeef1 on origin/dev", ref="HEAD", repo=str(ROOT)))


def test_must_keep_sha_that_is_an_ancestor():
    assert rc.check("req1141", "no code change needed, fix %s on origin/dev" % HEAD, ref="HEAD", repo=str(ROOT)) == []
