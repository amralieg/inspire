import base64
import types

import pytest

from v140_implement_test import READS, SHELL_FILES, _deploy_inspire, sdk_stub  # noqa: F401

ANSWERS = [RuntimeError("RESOURCE_DOES_NOT_EXIST: app churn-desk"),
           {"compute_status": {"state": "ACTIVE"}, "service_principal_client_id": "sp-1"},
           {"deployment_id": "dep1", "status": {"state": "SUCCEEDED"}}, {"url": "https://churn-desk.example/"}]


def _deploy(ns, serve):
    inst, context, calls, imported = _deploy_inspire(ns, list(ANSWERS))
    context["spec"]["outputs"]["app_options"]["decisions"] = False
    exported = inst.w_client.workspace.export

    def export(path, format=None):
        got = exported(path, format)
        data = serve(path, base64.b64decode(got.content))
        return types.SimpleNamespace(content=base64.b64encode(data).decode())

    inst.w_client.workspace.export = export
    return inst, context


def test_a_deployed_shell_that_differs_from_the_bundle_stops_the_deploy_before_it_starts(agent_ns, sdk_stub):
    inst, context = _deploy(agent_ns, lambda path, data: b"<html>old shell</html>" if path.endswith("static/index.html") else data)
    with pytest.raises(RuntimeError, match=r"older than the go/inspire bundle \(static/index.html differ"):
        inst._implement_deploy_app(context, "churn-desk", SHELL_FILES, READS, "g1", poll_s=0)


def test_a_deployed_shell_that_matches_the_bundle_deploys(agent_ns, sdk_stub):
    inst, context = _deploy(agent_ns, lambda path, data: data)
    assert inst._implement_deploy_app(context, "churn-desk", SHELL_FILES, READS, "g1", poll_s=0)["app_name"] == "churn-desk"


def test_the_stale_check_names_every_shell_file_that_differs(agent_ns):
    check = agent_ns["implement_app_stale_shell"]
    wanted = {"shell_core.py": "a\n", "app.py": "b\n", "static/index.html": "c\n", "inspire_app.json": "{}\n"}
    served = {"shell_core.py": b"a\n", "app.py": b"old\n", "static/index.html": b"", "inspire_app.json": b"stale"}
    assert check(wanted, lambda name: served[name]) == ["app.py", "static/index.html"]
    assert check(wanted, lambda name: wanted[name].encode()) == []
