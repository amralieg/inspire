"""REQ-E2E-01 / D-C90-03: a build refuses an App whose pages read a table another principal owns, naming the table."""
import ast
import os

LIB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "agent", "inspire_lib.py")


def _ns():
    """The function alone, compiled from inspire_lib.py (the notebook loader reads the older single-file notebook)."""
    source = open(LIB, encoding="utf-8").read()
    node = next(n for n in ast.parse(source).body if isinstance(n, ast.FunctionDef) and n.name == "implement_foreign_page_tables")
    scope = {}
    exec(compile(ast.Module(body=[node], type_ignores=[]), LIB, "exec"), scope)
    return scope


def test_foreign_owned_page_table_is_named_and_own_tables_pass():
    check = _ns()["implement_foreign_page_tables"]
    owners = {"cat.s1.a_results": "build-principal", "cat.s2.b_results": "another-principal"}
    pages = [{"result_table": "cat.s1.a_results"}, {"result_table": "cat.s2.b_results"}, {"result_table": ""}]
    assert check(pages, owners.get, "Build-Principal") == [("cat.s2.b_results", "another-principal")]
    assert check(pages[:1], owners.get, "build-principal") == []
    assert check(pages, owners.get, "") == [], "the identity is unknown: nothing is invented"
    assert check(pages, lambda t: "", "build-principal") == [], "an unreadable owner never blocks"
