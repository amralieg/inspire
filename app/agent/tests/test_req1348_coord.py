import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_relay_line_names_builder_state_and_session():
    m = _m()
    assert m.relay_line("walk620j", "WAITING", "s1") == "relay: walk620j WAITING s1"
    assert m.relay_line("a", "DONE", "") == "relay: a DONE"
