import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location("relay_check", pathlib.Path(__file__).resolve().parents[2] / "scripts" / "relay_check.py")
rc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rc)


def test_must_fail_a_profile_under_four_active_jobs():
    assert rc.check("req1456", "CI jobs active my-aws: 2, my-uae: 4, my-gcp: 4") == ["a profile under 4 active jobs"]


def test_must_fail_no_per_profile_count():
    assert rc.check("req1456", "CI jobs are active") == ["missing the active count per profile"]


def test_must_keep_four_active_on_every_profile():
    assert rc.check("req1456", "CI jobs active my-aws: 4, my-uae: 5, my-gcp: 4") == []
