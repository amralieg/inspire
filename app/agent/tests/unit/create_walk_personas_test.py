"""REQ-758: the 4-persona walk's least-privilege service principals are created by one script, never by hand."""
import importlib.util
import json
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
_spec = importlib.util.spec_from_file_location("create_walk_personas", APP / "scripts" / "create_walk_personas.py")
cp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(cp)


def test_four_personas_and_none_holds_an_admin_or_cluster_entitlement():
    assert [p["role"] for p in cp.PERSONAS] == ["installer", "starter", "viewer", "outsider"]
    for p in cp.PERSONAS:
        assert not set(p["entitlements"]) & {"allow-cluster-create", "allow-instance-pool-create"}
    assert cp.PERSONAS[3]["entitlements"] == []


def test_plan_prints_one_cli_command_per_persona_with_a_prefix():
    cmds = cp.plan("my-gcp", "w1")
    assert len(cmds) == 4
    assert all(c.startswith("databricks service-principals create --profile my-gcp") for c in cmds)
    assert "inspire-walk-w1-installer" in cmds[0]


def test_apply_is_idempotent_and_reports_ids():
    existing = [{"displayName": "inspire-walk-w1-installer", "id": "7"}]
    calls = []

    def run(args):
        calls.append(args)
        return json.dumps({"id": str(100 + len(calls)), "applicationId": "app-" + str(len(calls))})

    out = cp.apply("my-gcp", "w1", existing, run)
    assert [o["role"] for o in out] == ["installer", "starter", "viewer", "outsider"]
    assert out[0]["id"] == "7" and out[0]["created"] is False
    assert len(calls) == 3 and all(o["created"] for o in out[1:])


def test_main_needs_a_profile(capsys):
    assert cp.main([]) == 2
    assert cp.main(["my-gcp", "w1"]) == 0
    assert "service-principals create" in capsys.readouterr().out
