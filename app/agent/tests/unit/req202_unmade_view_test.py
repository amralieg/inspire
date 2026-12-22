import ast
import pathlib

_src = (pathlib.Path(__file__).resolve().parents[2] / "agent" / "inspire_lib.py").read_text()
_ns = {"inspire_owned_table": lambda v: v}
for node in ast.parse(_src).body:
    if isinstance(node, ast.FunctionDef) and node.name == "scope_views_unmade":
        exec(compile(ast.Module([node], []), "inspire_lib", "exec"), _ns)


class _Spark:
    def __init__(self, broken=()):
        self.ran, self.broken = [], set(broken)

    def sql(self, statement):
        if statement.split()[-1] in self.broken:
            raise RuntimeError("denied")
        self.ran.append(statement)


def test_a_view_the_live_app_never_had_is_dropped_and_a_saved_one_is_not():
    spark = _Spark()
    assert _ns["scope_views_unmade"](spark, {"c.s.new": None, "c.s.old": "CREATE OR REPLACE VIEW c.s.old AS SELECT 1"}) == {}
    assert spark.ran == ["DROP VIEW IF EXISTS c.s.new"]


def test_a_view_that_cannot_be_dropped_is_named():
    failed = _ns["scope_views_unmade"](_Spark(broken={"c.s.new"}), {"c.s.new": None})
    assert list(failed) == ["c.s.new"]
