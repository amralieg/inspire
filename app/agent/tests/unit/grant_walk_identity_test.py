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


def test_app_principal_plan_carries_every_privilege_of_the_source_check():
    """REQ-1116: the App's source check needs USE CATALOG, USE SCHEMA, SELECT and READ METADATA (backend/lib/implementNeeds.js);
    SELECT + USE SCHEMA alone leave the Build MVP wizard on "The App cannot read its sources yet"."""
    plan = gw.app_grant_plan("app-sp", ["cat_a"])
    assert plan == ["GRANT USE CATALOG, USE SCHEMA, SELECT, READ METADATA ON CATALOG `cat_a` TO `app-sp`"]


def test_main_app_flag_prints_the_app_plan(capsys):
    assert gw.main(["--app", "app-sp", "cat_a"]) == 0
    assert "READ METADATA ON CATALOG `cat_a` TO `app-sp`" in capsys.readouterr().out
    assert gw.main(["--app", "app-sp"]) == 2


def test_app_privileges_match_the_backend_source_needs():
    import re
    needs = (APP / "backend" / "lib" / "implementNeeds.js").read_text()
    wanted = set(re.findall(r"\['(USE CATALOG|USE SCHEMA|SELECT|READ METADATA)'", needs))
    assert set(gw.APP_READ) == wanted


def test_app_plan_also_gives_manage_so_the_app_can_grant_its_own_apps():
    """REQ-1151: the lifecycle walk's Build step makes a new App whose service principal go/inspire must give SELECT on the source
    table; it can only do that holding MANAGE or ownership there (inspire_lib implement_grants), else the build ends 'App not
    published: the App could not be given read access to 1 source table'. The --app plan prints that MANAGE grant too."""
    assert gw.app_manage_plan("app-sp", ["cat_a"]) == ["GRANT MANAGE ON CATALOG `cat_a` TO `app-sp`"]


def test_main_app_flag_prints_the_manage_grant(capsys):
    assert gw.main(["--app", "app-sp", "cat_a"]) == 0
    assert "GRANT MANAGE ON CATALOG `cat_a` TO `app-sp`" in capsys.readouterr().out
