"""REQ-408 (D-C62-13): the MVP App shell asks SELECT on the schema in its Permission Required dialog and its Request for Access, never one
line per table ("instead of adding SELECT on 10 tables in 1 schema, add select on the schema")."""
from v141_app_shell_test import shell  # noqa: F401  (puts the App shell server on sys.path)

import shell_core  # noqa: E402

P = "`signed-in@example.com`"
TEN = [f"GRANT SELECT ON TABLE `main`.`s`.`t{i}` TO {P}" for i in range(10)]
USE = [f"GRANT USE CATALOG ON CATALOG `main` TO {P}", f"GRANT USE SCHEMA ON SCHEMA `main`.`s` TO {P}"]


def test_ten_tables_of_one_schema_are_one_select_on_schema_line():
    assert shell_core.coarse_grants([*USE, *TEN]) == [*USE, f"GRANT SELECT ON SCHEMA `main`.`s` TO {P}"]


def test_the_request_for_access_asks_the_schema_securable_once():
    reqs = shell_core.rfa_requests([*USE, *TEN])
    assert [r for r in reqs if r["securable"]["type"] == "TABLE"] == []
    assert [r["securable"]["full_name"] for r in reqs if "SELECT" in r["permissions"]] == ["main.s"]
