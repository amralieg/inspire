"""D-GRAIN-3A (Amr, PRESENT): ask at the picked level. A table or schema pick asks at schema level, a whole-catalog pick at catalog
level, never one line per table. The notebook choke point is implement_permission_entry. Must-keep runs the real notebook code;
must-fail runs the same check on a stand-in where the coarsening is broken (a temp stub, nothing written into src)."""
from rfa_notebook_grant_scope_test import notebook_helpers

P = "`p@example.com`"
USE_CAT = f"GRANT USE CATALOG ON CATALOG `main` TO {P}"
USE_SCH = f"GRANT USE SCHEMA ON SCHEMA `main`.`s` TO {P}"
TABLES = [f"GRANT SELECT ON TABLE `main`.`s`.`t{i}` TO {P}" for i in range(10)]


def grain_problems(ns):
    """What is wrong with the asked statements, as a list (empty = right)."""
    problems = []
    schema_level = ns["implement_permission_entry"](P, [USE_CAT, USE_SCH, *TABLES], "why")["statements"]
    if schema_level != [USE_CAT, USE_SCH, f"GRANT SELECT ON SCHEMA `main`.`s` TO {P}"]:
        problems.append(f"table pick not asked at schema level: {len(schema_level)} lines")
    whole = ns["inspire_coarse_grants"]([USE_CAT, USE_SCH, *TABLES[:2]], ["main"])
    if whole != [USE_CAT, f"GRANT SELECT ON CATALOG `main` TO {P}"]:
        problems.append(f"whole-catalog pick not asked at catalog level: {whole}")
    return problems


def test_must_keep_real_notebook_asks_at_the_picked_level():
    assert grain_problems(notebook_helpers()) == []


def test_must_fail_stand_in_that_asks_one_line_per_table_is_caught():
    ns = notebook_helpers()
    ns["inspire_coarse_grants"] = lambda statements, whole_catalogs=(): list(statements)  # planted: no coarsening
    ns["implement_permission_entry"] = lambda principal, statements, why, exact=False: {"statements": [s for s in statements if s]}
    problems = grain_problems(ns)
    assert len(problems) == 2 and "schema level" in problems[0] and "catalog level" in problems[1]
