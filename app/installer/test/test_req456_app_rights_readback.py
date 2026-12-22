import pytest

import support

setup = support.load_setup()
SP = "sp-1111"


def ctx_for(held):
    def api_get(path):
        kind, rest = path.split("effective-permissions/")[1].split("?")[0].split("/", 1)
        who = path.split("principal=")[-1]
        privileges = held.get((kind, rest, who), ())
        return {"privilege_assignments": [{"privileges": [{"privilege": p} for p in privileges]}]}
    return {"CATALOG": "main", "SCHEMA": "inspire", "api_get": api_get}


ALL = ["USE_SCHEMA", "CREATE_TABLE", "MODIFY", "SELECT"]


def test_stops_with_the_exact_grant_when_the_app_principal_cannot_select_in_the_inspire_schema():
    held = {("schema", "main.inspire", SP): ["USE_SCHEMA", "CREATE_TABLE", "MODIFY"]}
    with pytest.raises(RuntimeError) as stop:
        setup._stop_on_unread_app_rights(ctx_for(held), SP)
    assert f"GRANT SELECT ON SCHEMA `main`.`inspire` TO `{SP}`" in str(stop.value)
    assert "GRANT MODIFY" not in str(stop.value)


def test_all_privileges_cover_every_need():
    setup._stop_on_unread_app_rights(ctx_for({("schema", "main.inspire", SP): ["ALL_PRIVILEGES"]}), SP)


def test_passes_when_the_app_principal_holds_all_four():
    setup._stop_on_unread_app_rights(ctx_for({("schema", "main.inspire", SP): ALL}), SP)
