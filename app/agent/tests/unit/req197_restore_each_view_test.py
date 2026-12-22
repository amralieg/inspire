import ast
import pathlib
import re

_src = (pathlib.Path(__file__).resolve().parents[2] / "agent" / "inspire_lib.py").read_text()
_ns = {"re": re, "inspire_owned_table": lambda v: v, "inspire_redact_text": lambda t, a, b: t}
for node in ast.parse(_src).body:
    if isinstance(node, ast.FunctionDef) and node.name in ("scope_view_restore_sql", "scope_views_restore"):
        exec(compile(ast.Module([node], []), "inspire_lib", "exec"), _ns)


class _Spark:
    def __init__(self, broken=()):
        self.ran, self.broken = [], set(broken)

    def sql(self, statement):
        view = statement.split()[4]
        if view in self.broken:
            raise RuntimeError("PERMISSION_DENIED")
        self.ran.append(view)


SAVED = {"c.s.a": "CREATE OR REPLACE VIEW c.s.a AS SELECT 1", "c.s.b": "CREATE OR REPLACE VIEW c.s.b AS SELECT 2",
         "c.s.c": "CREATE OR REPLACE VIEW c.s.c AS SELECT 3"}


def test_one_view_that_cannot_be_restored_does_not_stop_the_others():
    spark = _Spark(broken={"c.s.b"})
    failed = _ns["scope_views_restore"](spark, SAVED)
    assert spark.ran == ["c.s.a", "c.s.c"]
    assert list(failed) == ["c.s.b"] and "PERMISSION_DENIED" in failed["c.s.b"]


def test_every_view_is_restored_when_nothing_fails():
    spark = _Spark()
    assert _ns["scope_views_restore"](spark, SAVED) == {}
    assert spark.ran == ["c.s.a", "c.s.b", "c.s.c"]
