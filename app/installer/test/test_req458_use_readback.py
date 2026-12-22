import types

import pytest

import support

setup = support.load_setup()
USERS = setup.NEW_APPS_ACCOUNT_USERS


def ctx_for(held):
    def api_get(path):
        kind, rest = path.split("effective-permissions/")[1].split("?")[0].split("/", 1)
        privileges = held.get((kind, rest.replace("%20", " ")), ())
        return {"privilege_assignments": [{"privileges": [{"privilege": p} for p in privileges]}]}
    return {"CATALOG": "main", "SCHEMA": "inspire", "SCHEMA_MODE": False, "DATA_CATALOGS": ["main", "sales"], "api_get": api_get}


FULL = {("catalog", "main"): ["USE_CATALOG"], ("schema", "main.inspire"): ["USE_SCHEMA"],
        ("catalog", "sales"): ["USE_CATALOG", "USE_SCHEMA"]}


def test_stops_with_the_exact_grants_when_account_users_miss_use_on_a_data_catalog():
    held = dict(FULL)
    held[("catalog", "sales")] = []
    with pytest.raises(RuntimeError) as stop:
        setup._stop_on_unread_account_use(ctx_for(held))
    assert f"GRANT USE CATALOG ON CATALOG `sales` TO `{USERS}`" in str(stop.value)
    assert "ON CATALOG `main`" not in str(stop.value)


def test_stops_when_the_inspire_schema_use_is_missing():
    held = dict(FULL)
    del held[("schema", "main.inspire")]
    with pytest.raises(RuntimeError) as stop:
        setup._stop_on_unread_account_use(ctx_for(held))
    assert f"GRANT USE SCHEMA ON SCHEMA `main`.`inspire` TO `{USERS}`" in str(stop.value)


def test_passes_when_every_use_privilege_is_held():
    setup._stop_on_unread_account_use(ctx_for(FULL))
