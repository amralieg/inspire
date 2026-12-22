import importlib.util, pathlib
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "coord_status.py"
def _m():
    s = importlib.util.spec_from_file_location("coord_status", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_walks_skip_workspaces_that_failed_most_runs():
    m = _m()
    stats = {"scratch_a": (35, 37), "scratch_b": (1, 12), "scratch_c": (0, 0)}
    assert m.walk_workspaces(stats) == ["scratch_b", "scratch_c"]
