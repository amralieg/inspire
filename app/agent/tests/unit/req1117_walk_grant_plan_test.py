import importlib.util
import pathlib

P = pathlib.Path(__file__).resolve().parents[3] / "scripts" / "grant_walk_identity.py"
spec = importlib.util.spec_from_file_location("gwi", P)
gwi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gwi)


def test_walk_plan_covers_persona_and_app(capsys):
    plan = gwi.walk_grant_plan("p@x", "app-sp", ["c1", "c2"])
    assert len(plan) == 4
    assert all("`p@x`" in l for l in plan[:2]) and all("`app-sp`" in l for l in plan[2:])
    assert "READ METADATA" in plan[2] and "READ METADATA" not in plan[0]


def test_main_walk_prints_both_and_rejects_short(capsys):
    assert gwi.main(["--walk", "p@x", "app-sp", "c1"]) == 0
    assert len(capsys.readouterr().out.strip().splitlines()) == 2
    assert gwi.main(["--walk", "p@x", "app-sp"]) == 2
