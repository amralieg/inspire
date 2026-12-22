import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_beat.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_beat", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m

def test_walks_blocked_while_install_failed():
    m = _m()
    assert m.walk_block_reason({"build": "SUCCESS", "install": "FAILED"}) == "install FAILED"
    assert m.walk_block_reason({"build": "SUCCESS", "install": "SUCCESS"}) is None
    assert m.walk_block_reason({"build": "FAILED", "install": "SUCCESS"}) == "build FAILED"
