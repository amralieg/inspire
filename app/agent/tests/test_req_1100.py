import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_not_found_with_wizard_open_is_a_walk_artefact():
    m = _m()
    assert m.classify_not_found({"status": "NOT-FOUND", "wizard_open": True}) == "artefact"
    assert m.classify_not_found({"status": "NOT-FOUND", "wizard_open": False}) == "defect"
    assert m.classify_not_found({"status": "PASS", "wizard_open": True}) == "pass"
