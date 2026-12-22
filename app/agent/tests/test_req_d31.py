import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "fixture_guard.py"
def _m():
    s = importlib.util.spec_from_file_location("fixture_guard", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_fixture_only_change_keeps_every_assertion():
    m = _m()
    old = "def t():\n    x = {}\n    assert x == 1\n    self.assertEqual(a, 2)\n"
    assert m.assertion_edits(old, old.replace("x = {}", "x = {\"mayEdit\": True}")) == []
    assert m.assertion_edits(old, old.replace("== 1", "== 2")) == ["assert x == 1", "assert x == 2"]
