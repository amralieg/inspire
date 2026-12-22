"""REQ-761-c27: Inspire CI runs that cannot use serverless go to one ephemeral job cluster capped at a stated worker count, set in the CI script."""
import importlib.util
import os

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
SHA = "b" * 40
CLASSIC = {"node_type_id": "node-x", "spark_version": "15.4.x-scala2.12"}


def _load(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _cluster_is_capped_and_ephemeral(ci):
    """True when the payload carries exactly one new_cluster (ends with the run) autoscaled within the stated cap."""
    p = ci.build_payload(SHA, "py", "1/4", "", "/nb", "/snap", classic=CLASSIC)
    task = p["tasks"][0]
    cl = task.get("new_cluster") or {}
    ephemeral = not any(k in task or k in p for k in ("existing_cluster_id", "job_cluster_key", "job_clusters"))
    return ephemeral and cl.get("autoscale", {}).get("max_workers") == ci.CLASSIC_MAX_WORKERS and 1 < ci.CLASSIC_MAX_WORKERS <= 16


def test_real_ci_script_caps_the_classic_cluster():
    ci = _load(os.path.join(SCRIPTS, "serverless_ci.py"), "ci_real_761")
    assert _cluster_is_capped_and_ephemeral(ci)
    # the check refuses an uncapped cluster on the real code
    p = ci.build_payload(SHA, "py", "1/4", "", "/nb", "/snap", classic=CLASSIC)
    p["tasks"][0]["new_cluster"]["autoscale"]["max_workers"] = 10**3
    try:
        ci.check_payload(p, True)
        raise AssertionError("uncapped cluster accepted")
    except ValueError:
        pass


def test_planted_uncapped_copy_is_caught(tmp_path):
    src = open(os.path.join(SCRIPTS, "serverless_ci.py"), encoding="utf-8").read()
    assert '"max_workers": CLASSIC_MAX_WORKERS' in src
    broken = src.replace('"max_workers": CLASSIC_MAX_WORKERS', '"max_workers": 1000')
    broken = broken.replace("HERE = os.path.dirname(os.path.abspath(__file__))", "HERE = %r" % SCRIPTS)
    stub = tmp_path / "serverless_ci.py"
    stub.write_text(broken, encoding="utf-8")
    assert not _cluster_is_capped_and_ephemeral(_load(str(stub), "ci_stub_761"))
