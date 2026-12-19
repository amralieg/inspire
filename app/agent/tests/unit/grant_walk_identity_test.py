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


def test_app_plan_never_gives_manage_and_shares_read_through_account_users(capsys):
    """REQ-1151: the run guard (SEC-01) refuses an App holding a write privilege on a source, and MANAGE is one, so the plan never
    prints MANAGE. The lifecycle walk's built App gets its read access because `account users` holds it (inspire_lib implement_grants)."""
    plan = gw.app_shared_read_plan("app-sp", ["cat_a.fx"])
    assert plan == ["GRANT USE CATALOG ON CATALOG `cat_a` TO `account users`",
                    "GRANT USE SCHEMA, SELECT, READ METADATA ON SCHEMA `cat_a`.`fx` TO `account users`"]
    assert gw.main(["--app", "app-sp", "cat_a.fx"]) == 0
    out = capsys.readouterr().out
    assert "MANAGE" not in out and "TO `account users`" in out
