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


def _stale_shell_inst(agent_ns):
    inst = _inspire(agent_ns, FakeSpark())
    inst.w_client = types.SimpleNamespace(workspace=types.SimpleNamespace(mkdirs=lambda path: None, export=lambda **k: types.SimpleNamespace(content="")))
    inst._implement_api = lambda method, path, body=None, query=None: {}
    return inst


def test_writing_app_files_back_does_not_demand_the_current_shell_so_an_undo_restores_an_older_build(agent_ns):
    inst = _stale_shell_inst(agent_ns)
    inst._implement_require_current_shell = lambda source, files: (_ for _ in ()).throw(RuntimeError("stale shell"))
    inst._implement_write_app_files("/W/src", {"app.py": "old", "requirements.txt": ""})


def test_the_inside_page_host_demands_the_current_shell_after_it_writes_the_files(agent_ns):
    inst = _stale_shell_inst(agent_ns)
    order = []
    inst._implement_mvp_dirs = lambda use_case, key: {"mvp": "/W/mvp"}
    inst._implement_app_block_files = lambda files, source, held: {}
    inst._implement_app_warehouse = lambda context: "wh"
    inst._implement_write_app_files = lambda source, files: order.append("write")
    inst._implement_require_current_shell = lambda source, files: order.append("require")
    inst._implement_app_host_page({"key": (5150, "N01-U01", 2), "use_case": "N01-U01", "uc_id": "N01-U01"}, {"name": "desk"}, {"inspire_app.json": "{}"})
    assert order == ["write", "require"]


def test_the_app_deploy_loop_demands_the_current_shell_after_each_write_and_before_the_deployment(agent_ns):
    import ast
    import _agentload
    tree = ast.parse(_agentload.agent_source())
    deploy = next(n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef) and n.name == "_implement_deploy_app")
    lines = {name: sorted(n.lineno for n in ast.walk(deploy) if isinstance(n, ast.Call) and getattr(n.func, "attr", "") == name)
             for name in ("_implement_write_app_files", "_implement_require_current_shell", "_implement_app_deployment")}
    assert len(lines["_implement_require_current_shell"]) == 1
    assert lines["_implement_write_app_files"][-1] < lines["_implement_require_current_shell"][0] < lines["_implement_app_deployment"][0]
