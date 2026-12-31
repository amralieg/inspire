import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_route_walk_runs_at_both_viewports_once_the_session_is_finished():
    m = _m()
    assert m.route_walk_cmds("s9", "R04g", "Finished") == ["node route_walk.mjs --session s9 R04g --viewport desktop", "node route_walk.mjs --session s9 R04g --viewport laptop"]
    assert m.route_walk_cmds("s9", "R04g", "Running") == []
