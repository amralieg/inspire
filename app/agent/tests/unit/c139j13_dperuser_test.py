import ast
import re
from pathlib import Path

LIB = Path(__file__).resolve().parents[2] / "agent" / "inspire_lib.py"
SOURCE = LIB.read_text()
READ_NEEDS = (("SELECT", "table", ("table",)),)
MODIFY_NEED = ("MODIFY", "table", ("table",))


def _text():
    cls = next(n for n in ast.walk(ast.parse(SOURCE)) if isinstance(n, ast.FunctionDef) and n.name == "_implement_app_owned_writes")
    return ast.get_source_segment(SOURCE, cls)


class Stub:
    def __init__(self):
        self.result_needs = []
        self.siblings = []
        self.spark = None

    def _implement_app_write_access(self, table, client, rows, needs, why, ran):
        self.result_needs.append(needs)
        return []

    def _implement_app_sibling_access(self, table, suffix, columns, refused, client, ran):
        self.siblings.append(suffix)
        return []


def _run(text, **kw):
    import textwrap
    ns = {"IMPLEMENT_READ_NEEDS": READ_NEEDS, "IMPLEMENT_MODIFY_NEED": MODIFY_NEED, "INSPIRE_VALUE_AT_STAKE": "value_at_stake",
          "INSPIRE_ASSUMPTIONS_SUFFIX": "_assumptions", "INSPIRE_ASSUMPTION_COLUMNS": (), "implement_assumptions_refused": lambda i: "",
          "inspire_table_schema": lambda spark, table: []}
    exec(compile(textwrap.dedent(text), "owned", "exec"), ns)
    stub = Stub()
    args = dict(options={"modify": True}, rows=[], ran=[], settings=True, impact=None, per_user=True, decides=False)
    args.update(kw)
    ns["_implement_app_owned_writes"](stub, "c.s.t", "sp", args["options"], args["rows"], args["ran"], args["settings"], args["impact"], args["per_user"], args["decides"])
    return stub


def test_d_peruser_must_keep_a_per_user_app_gets_only_its_settings_table_and_no_result_table_modify():
    stub = _run(_text())
    assert stub.result_needs == [] and stub.siblings == ["_assumptions"]


def test_d_peruser_must_keep_a_shared_app_with_modify_on_still_gets_result_table_modify():
    assert _run(_text(), per_user=False).result_needs == [(MODIFY_NEED,)]


def test_d_peruser_must_fail_a_copy_that_gives_a_per_user_app_result_table_modify_is_caught():
    text = _text()
    broken = text.replace("if per_user:", "if False:", 1)
    assert broken != text
    assert _run(broken).result_needs == [(MODIFY_NEED,)]


def test_d_peruser_must_give_a_per_user_app_result_table_modify_only_when_it_records_decisions():
    text = _text()
    decided = _run(text, options={"decisions": True}, decides=True)
    assert decided.result_needs == [READ_NEEDS + (MODIFY_NEED,)] and decided.siblings == ["_assumptions"]
    assert _run(text, options={"decisions": True}, decides=False).result_needs == []
    assert _run(text, options={}, decides=True).result_needs == []
    assert _run(text.replace("if decides and options.get(\"decisions\") else []", "if True else []", 1), options={}, decides=False).result_needs != []
