import importlib.util
import pathlib

P = pathlib.Path(__file__).resolve().parents[3] / "scripts" / "grant_walk_identity.py"
spec = importlib.util.spec_from_file_location("gwi", P)
gwi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gwi)


def test_table_plan_dedupes_catalog_and_schema():
    plan = gwi.table_grant_plan("p", ["c.s.a", "c.s.b", "c.t.x"])
    assert plan.count("GRANT USE CATALOG ON CATALOG `c` TO `p`") == 1
    assert sum("USE SCHEMA" in l for l in plan) == 2
    assert "GRANT SELECT ON TABLE `c`.`s`.`b` TO `p`" in plan
    assert not any("ON CATALOG" in l and "SELECT" in l for l in plan)


def test_main_tables_rejects_bad_name(capsys):
    assert gwi.main(["--tables", "p", "c.s.a"]) == 0
    assert len(capsys.readouterr().out.strip().splitlines()) == 3
    assert gwi.main(["--tables", "p", "c.s"]) == 2
    assert gwi.main(["--tables", "p"]) == 2
