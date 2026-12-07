"""REQ-822: the walk-identity grant script names every catalog and every read privilege the walk needs."""
import importlib.util
import pathlib

APP = pathlib.Path(__file__).resolve().parents[3]  # app/
_spec = importlib.util.spec_from_file_location("grant_walk_identity", APP / "scripts" / "grant_walk_identity.py")
gw = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(gw)


def test_one_read_grant_per_catalog():
    plan = gw.grant_plan("walker", ["cat_a", "cat_b"])
    assert plan == [
        "GRANT USE CATALOG, BROWSE, USE SCHEMA, SELECT, READ VOLUME ON CATALOG `cat_a` TO `walker`",
        "GRANT USE CATALOG, BROWSE, USE SCHEMA, SELECT, READ VOLUME ON CATALOG `cat_b` TO `walker`",
    ]


def test_main_needs_a_principal_and_a_catalog(capsys):
    assert gw.main(["walker"]) == 2
    assert gw.main(["walker", "cat_a"]) == 0
    assert "ON CATALOG `cat_a` TO `walker`" in capsys.readouterr().out
