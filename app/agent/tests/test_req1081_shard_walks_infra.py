import importlib.util
import pathlib

import pytest

APP = pathlib.Path(__file__).resolve().parents[2]
_spec = importlib.util.spec_from_file_location("serverless_ci_1081", APP / "scripts" / "serverless_ci.py")
ci = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ci)


def test_req_1081_walks_are_sharded_round_robin_over_the_gate_profiles():
    out = ci.shard_walks(["w1", "w2", "w3", "w4", "w5"], ci.GATE_PROFILES)
    assert out == {"my-uae": ["w1", "w4"], "my-aws": ["w2", "w5"], "my-gcp": ["w3"]}
    assert sorted(sum(out.values(), [])) == ["w1", "w2", "w3", "w4", "w5"]


def test_req_1081_a_barred_profile_never_receives_walks():
    with pytest.raises(ValueError):
        ci.shard_walks(["w1"], ["my-uae", "my-adp"])


def test_req_1081_platform_failures_go_to_the_infra_builder_and_test_failures_do_not():
    assert ci.infra_failure("INTERNAL_ERROR FAILED", "no test verdict in the run output")
    assert ci.infra_failure(None, "not submitted")
    assert ci.infra_failure("TERMINATED FAILED", "HUNG at the job timeout: a.py")
    assert not ci.infra_failure("TERMINATED FAILED", "2 failed: t/a.py::x, t/b.py::y")
    assert not ci.infra_failure("SUCCESS", "")
