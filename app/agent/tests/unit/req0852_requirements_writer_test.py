"""REQ-0852 (D-C69-1): the requirements.txt the App is written with holds exactly fastapi and uvicorn, whatever the plan carried."""
import pytest


@pytest.mark.parametrize("held", ["fastapi\nuvicorn\npandas\n", "pandas\nrequests>=2\n", "", "fastapi==0.1\nuvicorn[standard]\n"])
def test_the_written_requirements_are_exactly_the_two_packages(agent_ns, held):
    assert agent_ns["implement_app_requirements"](held) == "fastapi\nuvicorn\n"


def test_the_app_file_writer_uploads_only_the_two_packages(agent_ns):
    import base64
    import types
    uploads = {}
    stub = types.SimpleNamespace(w_client=types.SimpleNamespace(workspace=types.SimpleNamespace(mkdirs=lambda folder: None)),
                                 _implement_api=lambda method, path, body: uploads.__setitem__(body["path"], base64.b64decode(body["content"]).decode()))
    owner = next(v for v in agent_ns.values() if isinstance(v, type) and "_implement_write_app_files" in v.__dict__)
    owner._implement_write_app_files(stub, "/ws/app", {"requirements.txt": "fastapi\nuvicorn\npandas\n", "app.py": "x = 1\n"})
    assert uploads["/ws/app/requirements.txt"] == "fastapi\nuvicorn\n"
    assert uploads["/ws/app/app.py"] == "x = 1\n"
