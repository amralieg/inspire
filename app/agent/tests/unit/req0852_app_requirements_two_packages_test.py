"""REQ-0852 (Amr, decision D-C69-1): a built App's requirements.txt holds exactly fastapi and uvicorn and nothing else (v176 gate, v142 merge)."""
from v176_offline_gate_test import _code_cells, _requirements_violations


def test_the_agent_writes_requirements_with_exactly_fastapi_and_uvicorn():
    assert _requirements_violations(_code_cells()) == []


def test_a_third_package_in_requirements_is_caught():
    planted = _code_cells() + ['files = {"requirements.txt": "fastapi\\nuvicorn\\npandas\\n"}']
    assert _requirements_violations(planted), "an extra package must fail the gate"


def test_the_merge_flow_still_ships_exactly_the_two_packages():
    import pathlib
    src = pathlib.Path(__file__).with_name("v142_merge_test.py").read_text()
    assert src.count('["requirements.txt"] == "fastapi\\nuvicorn\\n"') >= 2
