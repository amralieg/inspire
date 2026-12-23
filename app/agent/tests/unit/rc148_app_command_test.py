import base64
import types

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


def test_a_blank_requirements_file_is_written_with_the_two_packages_the_platform_environment_needs_to_start_the_page_server(agent_ns):
    fix = agent_ns["implement_app_file_text"]
    assert fix("requirements.txt", "") == "fastapi\nuvicorn\n" and fix("requirements.txt", "\n") == "fastapi\nuvicorn\n"
    assert fix("requirements.txt", "pandas\n") == "pandas\n" and fix("app.yaml", "") == "" and fix("requirements.txt", b"") == b""


def test_every_requirements_file_the_build_writes_lets_the_app_environment_start_uvicorn(agent_ns):
    inst = _inspire(agent_ns, FakeSpark())
    sent = []
    inst.w_client = types.SimpleNamespace(workspace=types.SimpleNamespace(mkdirs=lambda path: None))
    inst._implement_api = lambda method, path, body=None, query=None: sent.append(body)
    inst._implement_write_app_files("/W/src", {"requirements.txt": "", "app.yaml": 'command: ["uvicorn", "app:app"]\n'})
    written = {b["path"]: base64.b64decode(b["content"]).decode() for b in sent}
    assert written["/W/src/requirements.txt"] == "fastapi\nuvicorn\n"
    assert written["/W/src/app.yaml"] == 'command: ["uvicorn", "app:app"]\n'
