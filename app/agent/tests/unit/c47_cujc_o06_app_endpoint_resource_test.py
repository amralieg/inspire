"""REQ-C47-CUJ-C-O06: the App an MVP build publishes declares the model serving endpoint its agent calls as an App resource (hardening)."""
from v140_implement_test import NO_AUDIENCE, READS, SHELL_FILES, _deploy_inspire, sdk_stub  # noqa: F401
from v142_look_test import DEPLOYED, NEW_APP, _user_context


def test_REQ_C47_CUJ_C_O06_the_created_app_lists_a_serving_endpoint_resource(agent_ns, sdk_stub):  # REQ-C47-CUJ-C-O06
    held = [{"name": "serving-endpoint-1", "serving_endpoint": {"name": "databricks-claude-sonnet-4", "permission": "CAN_QUERY"}}]  # what the created App reports back
    created = {"compute_status": {"state": "ACTIVE"}, "service_principal_client_id": "sp-1", "resources": held}
    read = dict(created, user_api_scopes=["sql:restricted-query", "genie"])
    inst, context, calls, _imported = _deploy_inspire(agent_ns, NEW_APP + [created, read, NO_AUDIENCE] + DEPLOYED, access=[])
    # O06: with settings.agent.models empty the App names no endpoint (it ranks what the workspace lists), so there is nothing to declare; a configured model must be declared. The shared fixture stubs implement_app_models to [].
    agent_ns["implement_app_models"] = lambda: ["databricks-claude-sonnet-4"]
    inst._implement_deploy_app(_user_context(agent_ns, context, decisions=False), "churn-desk", SHELL_FILES, READS, "g1", poll_s=0)
    create = next(c for c in calls if c[:2] == ("POST", "/api/2.0/apps"))
    kinds = {k for r in create[2]["resources"] for k in r if k != "name"}
    assert any((r.get("serving_endpoint") or {}).get("name") == "databricks-claude-sonnet-4" for r in create[2]["resources"]), kinds
    assert "serving_endpoint" in kinds, f"the App resources are {sorted(kinds)}; none names the serving endpoint with CAN_QUERY"


def test_REQ_C47_CUJ_C_O06_the_created_app_declares_the_job_tag_endpoint_even_with_no_configured_models(agent_ns, sdk_stub):  # REQ-C47-CUJ-C-O06
    held = [{"name": "serving-endpoint-1", "serving_endpoint": {"name": "databricks-claude-sonnet-4", "permission": "CAN_QUERY"}}]  # what the created App reports back
    created = {"compute_status": {"state": "ACTIVE"}, "service_principal_client_id": "sp-1", "resources": held}
    read = dict(created, user_api_scopes=["sql:restricted-query", "genie"])
    inst, context, calls, _imported = _deploy_inspire(agent_ns, NEW_APP + [created, read, NO_AUDIENCE] + DEPLOYED, access=[])
    agent_ns["implement_app_models"] = lambda: []  # settings.agent.models empty: the only endpoint is the one the job tag names (config.ai_endpoint)
    context = _user_context(agent_ns, context, decisions=False)
    context["spec"].setdefault("config", {})["ai_endpoint"] = "databricks-claude-sonnet-4"
    inst._implement_deploy_app(context, "churn-desk", SHELL_FILES, READS, "g1", poll_s=0)
    create = next(c for c in calls if c[:2] == ("POST", "/api/2.0/apps"))
    assert {"name": "serving-endpoint-1", "serving_endpoint": {"name": "databricks-claude-sonnet-4", "permission": "CAN_QUERY"}} in create[2]["resources"]


def test_REQ_C47_CUJ_C_O06_a_model_service_or_free_text_is_never_a_serving_endpoint_resource(agent_ns, sdk_stub):  # REQ-C47-CUJ-C-O06, REQ-422
    # A roster model resolved to a Unity Gateway model service (system.ai.<model>, REQ-422) or a free-text config.ai_endpoint is no serving endpoint: the Apps API rejects the create ("Endpoint with name 'a table' does not exist" once the dotted name is masked).
    built = agent_ns["implement_app_resources"]([], {}, endpoints=["a table", "system.ai.claude-sonnet-4", "databricks-claude-sonnet-4"])
    assert [r["serving_endpoint"]["name"] for r in built if "serving_endpoint" in r] == ["databricks-claude-sonnet-4"]
    created = {"compute_status": {"state": "ACTIVE"}, "service_principal_client_id": "sp-1", "resources": [{"name": "serving-endpoint-1", "serving_endpoint": {"name": "databricks-claude-sonnet-4", "permission": "CAN_QUERY"}}]}
    read = dict(created, user_api_scopes=["sql:restricted-query", "genie"])
    inst, context, calls, _imported = _deploy_inspire(agent_ns, NEW_APP + [created, read, NO_AUDIENCE] + DEPLOYED, access=[])
    agent_ns["implement_app_models"] = lambda: ["system.ai.claude-sonnet-4", "databricks-claude-sonnet-4"]
    context = _user_context(agent_ns, context, decisions=False)
    context["spec"].setdefault("config", {})["ai_endpoint"] = "system.ai.claude-sonnet-4"
    inst._implement_deploy_app(context, "churn-desk", SHELL_FILES, READS, "g1", poll_s=0)
    create = next(c for c in calls if c[:2] == ("POST", "/api/2.0/apps"))
    named = {(r.get("serving_endpoint") or {}).get("name") for r in create[2]["resources"] if "serving_endpoint" in r}
    assert named == {"databricks-claude-sonnet-4"}, named
