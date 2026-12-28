"""REQ-761-c27: the CI script can run on one ephemeral classic job cluster, autoscaled within a stated cap, and nothing else may carry a cluster."""
import importlib.util
import os

import pytest

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
SHA = "b" * 40
CLASSIC = {"node_type_id": "nt", "spark_version": "sv"}


def _load():
    spec = importlib.util.spec_from_file_location("serverless_ci", os.path.join(SCRIPTS, "serverless_ci.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


ci = _load()


def _task(p):
    return p["tasks"][0]


def test_classic_payload_is_one_capped_autoscaled_job_cluster_and_no_environment():
    p = ci.check_payload(ci.build_payload(SHA, "py", "1/4", "", "/nb", "/snap", classic=CLASSIC), True)
    t = _task(p)
    assert t["new_cluster"]["autoscale"] == {"min_workers": 1, "max_workers": ci.CLASSIC_MAX_WORKERS}
    assert (t["new_cluster"]["node_type_id"], t["new_cluster"]["spark_version"]) == ("nt", "sv")
    assert "environments" not in p and "environment_key" not in t
    assert not any(k in p or k in t for k in ci.CLUSTER_KEYS if k != "new_cluster")


def test_classic_payload_over_the_cap_or_with_an_existing_cluster_is_rejected():
    p = ci.build_payload(SHA, "py", "1/4", "", "/nb", "/snap", classic=CLASSIC)
    _task(p)["new_cluster"]["autoscale"]["max_workers"] = ci.CLASSIC_MAX_WORKERS + 1
    with pytest.raises(ValueError, match="classic"):
        ci.check_payload(p, True)
    q = ci.build_payload(SHA, "py", "1/4", "", "/nb", "/snap", classic=CLASSIC)
    _task(q)["existing_cluster_id"] = "c-1"
    with pytest.raises(ValueError, match="classic"):
        ci.check_payload(q, True)


def test_without_classic_the_payload_stays_serverless():
    p = ci.build_payload(SHA, "py", "1/4", "", "/nb", "/snap")
    assert "new_cluster" not in _task(p) and p["environments"]
