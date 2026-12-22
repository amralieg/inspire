import support

setup = support.load_setup()
SP = "sp-1111"


def ctx_for(held, catalogs):
    def api_get(path):
        kind, rest = path.split("effective-permissions/")[1].split("?")[0].split("/", 1)
        who = path.split("principal=")[-1]
        return {"privilege_assignments": [{"privileges": [{"privilege": p} for p in held.get((kind, rest, who), ())]}]}
    return {"CATALOG": "main", "SCHEMA": "inspire", "DATA_CATALOGS": catalogs, "api_get": api_get}


def test_prints_the_exact_grant_for_each_source_privilege_the_app_lacks(capsys):
    held = {("catalog", "finance", SP): ["SELECT", "USE_SCHEMA"]}
    missing = setup._warn_unread_app_source_rights(ctx_for(held, ["finance"]), SP)
    assert missing == [f"GRANT USE CATALOG ON CATALOG `finance` TO `{SP}`", f"GRANT READ METADATA ON CATALOG `finance` TO `{SP}`"]
    assert "GRANT USE CATALOG ON CATALOG `finance`" in capsys.readouterr().out


def test_nothing_is_printed_when_the_app_holds_all_four(capsys):
    held = {("catalog", "finance", SP): ["USE_CATALOG", "USE_SCHEMA", "SELECT", "READ_METADATA"]}
    assert setup._warn_unread_app_source_rights(ctx_for(held, ["finance"]), SP) == []
    assert capsys.readouterr().out == ""
