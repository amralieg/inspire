"""REQ-0852 (D-C69-1): whatever requirements.txt the writer is given, the App installs exactly fastapi and uvicorn."""


def test_extra_packages_the_plan_names_are_dropped(agent_ns):
    assert agent_ns["implement_app_requirements"]("fastapi\nuvicorn\npandas==2.0\nrequests\n") == "fastapi\nuvicorn\n"


def test_empty_or_missing_requirements_still_install_the_two(agent_ns):
    for text in ("", None, "fastapi\n"):
        assert agent_ns["implement_app_requirements"](text) == "fastapi\nuvicorn\n"
