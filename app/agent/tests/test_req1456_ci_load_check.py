import importlib.util
import os

SCRIPTS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts")
spec = importlib.util.spec_from_file_location("ci_load_check", os.path.join(SCRIPTS, "ci_load_check.py"))
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)


def test_a_profile_with_fewer_than_four_active_runs_is_flagged_and_exits_1(capsys):
    runs = {"a": [1, 2, 3, 4], "b": [1, 2], "c": []}
    assert mod.main(["--profiles", "a,b,c"], lister=lambda p: runs[p]) == 1
    assert capsys.readouterr().out.splitlines() == ["b: 2 active CI runs, need 4", "c: 0 active CI runs, need 4"]


def test_every_profile_at_four_or_more_passes():
    assert mod.main(["--profiles", "a,b"], lister=lambda p: [0] * 5) == 0
