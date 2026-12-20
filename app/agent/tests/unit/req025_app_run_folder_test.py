"""REQ-025 / REQ-097: the go/inspire App saves the strategy document into the run's folder, so the run gives the App's service principal
CAN_MANAGE on the folder it makes. Without it docs/save answered 403 and the person was told to open the artifacts folder."""
import logging
import types

APP_SP = "app-sp-client-id"
FOLDER = "/Workspace/Shared/inspire/Acme"


class FakeApi:
    def __init__(self, refuse=False):
        self.calls, self.refuse = [], refuse

    def do(self, method, path, query=None, body=None):
        self.calls.append((method, path, body))
        if self.refuse and method == "PATCH":
            raise RuntimeError("[PERMISSION_DENIED] no MANAGE")
        if path.endswith("get-status"):
            return {"object_id": 77}
        if method == "GET":
            return {"access_control_list": [{"user_name": "me@example.com", "all_permissions": [{"permission_level": "IS_OWNER"}]}]}
        return {}


def _build(agent_ns, principal, refuse=False):
    cls = agent_ns["DatabricksInspire"]
    obj = cls.__new__(cls)
    obj.logger = logging.getLogger("req025")
    obj.session_output_dir = FOLDER
    obj._implement_params = {"inspire_app_client_id": principal}
    obj.w_client = types.SimpleNamespace(api_client=FakeApi(refuse))
    return obj


def test_the_run_gives_the_app_can_manage_on_its_output_folder(agent_ns):
    obj = _build(agent_ns, APP_SP)
    assert obj._grant_app_output_folder() == []
    patches = [c for c in obj.w_client.api_client.calls if c[0] == "PATCH"]
    assert [c[1] for c in patches] == ["/api/2.0/permissions/directories/77"]
    assert {"service_principal_name": APP_SP, "permission_level": "CAN_MANAGE"} in patches[0][2]["access_control_list"]


def test_no_app_principal_grants_nothing(agent_ns):
    obj = _build(agent_ns, "")
    assert obj._grant_app_output_folder() == []
    assert obj.w_client.api_client.calls == []


def test_a_refused_grant_is_a_warning_and_the_run_goes_on(agent_ns):
    obj = _build(agent_ns, APP_SP, refuse=True)
    warnings = obj._grant_app_output_folder()
    assert len(warnings) == 1 and FOLDER in warnings[0]
