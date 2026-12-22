import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "fixture_guard.py"
def _m():
    s = importlib.util.spec_from_file_location("fixture_guard", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_stub_gaps_name_what_the_stub_lacks():
    m = _m()
    assert m.stub_gaps({"get", "post", "HTTPError"}, {"get", "post", "put", "HTTPError", "Timeout"}) == ["Timeout", "put"]
    assert m.stub_gaps({"a"}, {"a"}) == []
