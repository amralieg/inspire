
from _nbload import implement_output_label  # noqa: F401
from v120_artifacts_support import FakeSpark
from v140_implement_test import _inspire, sdk_stub  # noqa: F401

PLATFORM_MESSAGE = 'App environment setup failed: command "uvicorn" not found. Check the command in app.yaml and the app\'s dependencies.'


def _deploy_message(agent_ns, message):
    inst = _inspire(agent_ns, FakeSpark())
    inst._implement_api = lambda method, path, body=None, query=None: {"deployment_id": "d1", "status": {"state": "FAILED", "message": message}}
    try:
        inst._implement_app_deployment("churn-desk", "/W/src", 10**12, 10, 0)
    except RuntimeError as e:
        return str(e)
    raise AssertionError("a FAILED deployment must raise")


def test_a_failed_deployment_names_the_command_the_platform_could_not_find(agent_ns):
    said = _deploy_message(agent_ns, PLATFORM_MESSAGE)
    assert 'command uvicorn not found' in said and "a data value" not in said


def test_a_failed_deployment_still_redacts_other_quoted_values(agent_ns):
    said = _deploy_message(agent_ns, 'App environment setup failed: command "uvicorn" not found; row "Jane Smith" was read')
    assert 'command uvicorn not found' in said and "Jane Smith" not in said
