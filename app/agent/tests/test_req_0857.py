import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_eta_line_form():
    m = _m()
    line = m.eta_line("2026-12-13T16:00Z", 12, 463, 2, 3, "9/h, 6 builders")
    assert line == "RC ETA: 2026-12-13T16:00Z / features open 12/463 / Critical 2 / High 3 / basis: 9/h, 6 builders"
    assert m.eta_line(None, 12, 463, 0, 0, "no rate yet").startswith("RC ETA: unknown /")
