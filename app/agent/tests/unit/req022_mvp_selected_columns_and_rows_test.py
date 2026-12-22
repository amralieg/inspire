"""REQ-022: the MVP build uses only the selected columns and rows, never the whole table.

Real path: the Launch Table Scope -> parse_table_scopes -> the publish gate implement_source_read_problems that every built MVP cell must
pass, and the rows-only scope that always names its columns. ALREADY-ON-DEV: rc15 L1 holds the fix; this file is the row-named proof and
adds the spellings a model writes that the first pins did not name (multi-line, format, upper case, CTE, subquery, joins, variables)."""
import copy

import pytest

from rc15_l1_scope_read_gate_test import (SALES, SCOPED_READS, UNSCOPED_READS, VIEW_DATABASE, scoped, _refused)  # noqa: F401

MORE_UNSCOPED = {
    "triple-quoted multi-line statement": 'df = spark.sql("""\n  SELECT sku\n  FROM main.s.sales\n  WHERE 1=1\n""")\n',
    "join on a new line": 'df = spark.sql("SELECT a.sku FROM main.s.other a\\n JOIN main.s.sales b ON a.sku=b.sku")\n',
    "str.format name": 'df = spark.sql("SELECT sku FROM {}".format("main.s.sales"))\n',
    "percent-format name": 'df = spark.sql("SELECT sku FROM %s" % "main.s.sales")\n',
    "format(delta).table": 'df = spark.read.format("delta").table("main.s.sales")\n',
    "read.load by table name": 'df = spark.read.load("main.s.sales")\n',
    "inside a CTE": 'df = spark.sql("WITH t AS (SELECT sku FROM main.s.sales) SELECT * FROM t")\n',
    "inside a subquery": 'df = spark.sql("SELECT * FROM (SELECT sku FROM main.s.sales) x")\n',
    "upper-case name": 'df = spark.sql("SELECT sku FROM MAIN.S.SALES")\n',
    "table joined into another frame": 'df = spark.sql("SELECT 1").join(spark.table("main.s.sales"), "sku")\n',
    "statement held in a variable": 'q = "SELECT sku FROM main.s.sales"\ndf = spark.sql(q)\n',
    "a %sql magic cell": '%sql\nSELECT sku FROM main.s.sales\n',
    "a %sql cell by the bare name": '%sql\nSELECT * FROM sales\n',
    "a %scala cell": '%scala\nval df = spark.table("main.s.sales")\n',
}


@pytest.mark.parametrize("label", sorted(set(UNSCOPED_READS) | set(MORE_UNSCOPED)))
def test_req022_an_mvp_cell_that_reads_the_whole_scoped_table_is_refused(scoped, label):
    code = {**UNSCOPED_READS, **MORE_UNSCOPED}[label]
    problems = _refused(scoped, code)
    assert problems, f"{label}: the MVP would read all of {SALES}, not the selected columns and rows"
    assert scoped["implement_source_read_block"](problems), "and the block stops the MVP from publishing"


@pytest.mark.parametrize("label", sorted(SCOPED_READS))
def test_req022_a_read_through_the_scope_helper_publishes(scoped, label):
    assert _refused(scoped, SCOPED_READS[label]) == []


def test_req022_a_sql_cell_on_the_scope_view_and_a_markdown_cell_naming_the_table_publish(scoped):
    assert _refused(scoped, '%sql\nSELECT sku FROM sales_v\n') == []
    assert _refused(scoped, '%md\nThe main.s.sales table feeds this MVP.\n') == []


def test_req022_the_scope_view_carries_only_the_selected_columns_and_rows(scoped):
    class Spark:
        def __init__(self):
            self.statements = []

        def sql(self, statement):
            self.statements.append(" ".join(str(statement).split()))

    spark = Spark()
    scoped["create_scope_views"](spark, scoped["INSPIRE_TABLE_SCOPES"])
    view = " ".join(spark.statements)
    assert "sku" in view and "brand" in view and "sold_on" in view
    assert "SELECT *" not in view.upper(), view
    assert "alpha" in view, "the row filter is in the view"


def test_req022_a_rows_only_scope_names_the_columns_the_table_has(agent_ns):
    columns = {SALES: ["sku", "brand", "sold_on"]}
    data = {"tables": {}, "removed_tables": [], "filters": [{"table": SALES, "column": "brand", "op": "=", "values": ["alpha"]}],
            "column_roles": {}, "window": {}, "run_profile": "preview", "notes": ""}
    scopes = agent_ns["implement_table_scopes"](copy.deepcopy(data), [SALES], VIEW_DATABASE, "7", lambda table: columns[table])
    assert scopes[SALES]["columns"] == columns[SALES]
