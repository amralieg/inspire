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


def _same_quote_nested_fstrings(source):
    """Line numbers where an f-string replacement field holds a string or f-string with the f-string's own quote: Python 3.12+ only (SyntaxError on 3.11)."""
    import io
    import tokenize
    found, stack = [], []
    for tok in tokenize.generate_tokens(io.StringIO(source).readline):
        if tok.type == tokenize.FSTRING_START:
            quote = tok.string.lstrip("rRbBfFuU")
            if stack and stack[-1][1] == quote:
                found.append(tok.start[0])
            stack.append((tok.start[0], quote))
        elif tok.type == tokenize.FSTRING_END:
            stack.pop()
        elif tok.type == tokenize.STRING and stack and tok.string.lstrip("rRbBfFuU").startswith(stack[-1][1]):
            found.append(tok.start[0])
    return found


def _sources():
    import json
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
    yield "agent/inspire_lib.py", open(LIB, encoding="utf-8").read()
    yield "app/inspire_lib.py", open(os.path.join(root, "inspire_lib.py"), encoding="utf-8").read()
    for rel in ("agent/agent/dbx_inspire_ai_agent.ipynb", "dbx_inspire_ai_agent.ipynb"):
        nb = json.load(open(os.path.join(root, *rel.split("/")), encoding="utf-8"))
        yield rel, "".join("".join(c["source"]) + "\n" for c in nb["cells"] if c["cell_type"] == "code" and not "".join(c["source"]).lstrip().startswith("%"))


def test_no_fstring_reuses_its_own_quote_so_the_library_loads_on_python_311():
    """The library must parse before its environment-version guard can explain; 3.11 rejects a same-quote string inside an f-string."""
    bad = {name: _same_quote_nested_fstrings(src) for name, src in _sources()}
    assert not any(bad.values()), bad
