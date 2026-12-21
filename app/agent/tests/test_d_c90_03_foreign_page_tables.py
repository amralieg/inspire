"""REQ-E2E-01 / D-C90-03: a build refuses an App whose pages read a table another principal owns, naming the table."""
import ast
import os

LIB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "agent", "inspire_lib.py")


def _ns():
    """The function alone, compiled from inspire_lib.py (the notebook loader reads the older single-file notebook)."""
    source = open(LIB, encoding="utf-8").read()
    names = {"implement_foreign_page_tables", "implement_table_owner_read", "implement_owner_shown", "implement_reply_grants_read"}
    body = [n for n in ast.parse(source).body if (isinstance(n, ast.FunctionDef) and n.name in names)
            or (isinstance(n, ast.Assign) and any(getattr(x, "id", "") == "IMPLEMENT_OWNER_UNREADABLE" for x in n.targets))]
    scope = {}
    exec(compile(ast.Module(body=body, type_ignores=[]), LIB, "exec"), scope)
    return scope


def test_foreign_owned_page_table_is_named_and_own_tables_pass():
    check = _ns()["implement_foreign_page_tables"]
    owners = {"cat.s1.a_results": "build-principal", "cat.s2.b_results": "another-principal"}
    pages = [{"result_table": "cat.s1.a_results"}, {"result_table": "cat.s2.b_results"}, {"result_table": ""}]
    assert check(pages, owners.get, "Build-Principal") == [("cat.s2.b_results", "another-principal")]
    assert check(pages[:1], owners.get, "build-principal") == []
    assert check(pages, owners.get, "") == [], "the identity is unknown: nothing is invented"
    assert check(pages, lambda t: "", "build-principal") == [], "an unreadable owner never blocks"


def test_req_1531_the_owner_lookup_never_assumes_an_owner_and_an_unreadable_one_still_refuses():
    ns = _ns()
    read, check, shown = ns["implement_table_owner_read"], ns["implement_foreign_page_tables"], ns["implement_owner_shown"]

    class Table:  # the shape tables.get answers: .owner is the principal as Unity Catalog holds it
        def __init__(self, owner):
            self.owner = owner

    def boom(_):
        raise RuntimeError("PERMISSION_DENIED")

    assert read(lambda t: Table("5a22f93a-f935-41ff-a045-5e1efade33c7"), "`c`.`s`.`t`") == "5a22f93a-f935-41ff-a045-5e1efade33c7"
    assert read(lambda t: Table("unknown"), "c.s.t") == "unknown"
    assert read(lambda t: Table(None), "c.s.t") == "unknown", "no owner in the answer is not the build's own"
    assert read(boom, "c.s.t") == "unknown", "a failed lookup is not the build's own"
    pages = [{"result_table": "c.s.a"}]
    for get in (lambda t: Table("unknown"), lambda t: Table(None), boom):
        refused = check(pages, lambda t, g=get: read(g, t), "build-principal")
        assert [t for t, _ in refused] == ["c.s.a"], "an owner that cannot be read refuses"
        assert shown(refused[0][1]) == "an owner go/inspire cannot read"
    assert check(pages, lambda t: read(lambda x: Table("other-principal"), t), "build-principal") == [("c.s.a", "other-principal")]
    assert check(pages, lambda t: read(lambda x: Table("Build-Principal"), t), "build-principal") == []


def test_req_1531_an_unnamed_owner_is_not_another_principal_when_the_build_can_read_the_table():
    ns = _ns()
    check, grants = ns["implement_foreign_page_tables"], ns["implement_reply_grants_read"]
    pages = [{"result_table": "c.s.mine"}, {"result_table": "c.s.gone"}, {"result_table": "c.s.foreign"}]
    owners = {"c.s.mine": "build-principal", "c.s.gone": "unknown", "c.s.foreign": "other-principal"}
    readable = {"c.s.gone": True, "c.s.foreign": True}
    refused = check(pages, owners.get, "build-principal", lambda t: readable.get(t, False))
    assert refused == [("c.s.foreign", "other-principal")], "a named foreign owner is refused even when readable; an unnamed readable one passes"
    assert [t for t, _ in check(pages[1:2], owners.get, "build-principal", lambda t: False)] == ["c.s.gone"], "unnamed and unreadable still refuses"
    assert [t for t, _ in check(pages[1:2], owners.get, "build-principal")] == ["c.s.gone"], "no readability probe: refuses as before"
    assert grants({"privilege_assignments": [{"principal": "me", "privileges": [{"privilege": "SELECT"}]}]}) is True
    assert grants({"privilege_assignments": [{"privileges": [{"privilege": "BROWSE"}]}]}) is False
    assert grants({}) is False and grants(None) is False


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
