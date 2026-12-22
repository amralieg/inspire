import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_prove_or_close():
    m = _m()
    assert m.prove_or_close(["a", "b"], ["a"]) == [("a", "keep"), ("b", "close")]
    assert m.prove_or_close([], ["a"]) == []
    assert m.check("prove_or_close", [["x"], []]) == [("x", "close")]
