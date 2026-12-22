"""REQ-AUD-03: a write to a customer table is refused before it reaches the engine; Inspire-schema writes and reads pass."""
import pytest

import _agentload


class Engine:
    def __init__(self):
        self.ran = []

    def sql(self, query, *args, **kwargs):
        self.ran.append(query)
        return query


DB = "inspire_cat.inspire_sch"
CUSTOMER_WRITES = [
    "DROP TABLE sales.crm.orders",
    "drop table if exists `sales`.`crm`.`orders`",
    "  \n -- hi\n DELETE FROM sales.crm.orders WHERE 1=1",
    "/* x */ UPDATE sales.crm.orders SET a = 1",
    "MERGE INTO sales.crm.orders t USING inspire_cat.inspire_sch.s s ON t.id = s.id WHEN MATCHED THEN DELETE",
    "INSERT INTO sales.crm.orders SELECT * FROM inspire_cat.inspire_sch.s",
    "INSERT OVERWRITE TABLE sales.crm.orders SELECT 1",
    "TRUNCATE TABLE sales.crm.orders",
    "ALTER TABLE sales.crm.orders ADD COLUMNS (x INT)",
    "CREATE OR REPLACE TABLE sales.crm.orders AS SELECT 1",
    "CREATE OR REPLACE VIEW `sales`.`crm`.`orders` AS SELECT 1",
    "WITH c AS (SELECT 1) INSERT INTO sales.crm.orders SELECT * FROM c",
    "DELETE FROM orders",
    "DROP SCHEMA sales.crm CASCADE",
    "OPTIMIZE sales.crm.orders",
    "INSERT OVERWRITE DIRECTORY '/tmp/x' SELECT 1",
]


@pytest.fixture(scope="module")
def ns():
    return _agentload.load_agent_namespace()


@pytest.mark.parametrize("sql", CUSTOMER_WRITES)
def test_customer_write_refused_and_never_executed(ns, sql):
    engine = Engine()
    guarded = ns["InspireWriteGuardSpark"](engine, DB)
    with pytest.raises(PermissionError, match="refused"):
        guarded.sql(sql)
    assert engine.ran == []


@pytest.mark.parametrize("sql", [
    "CREATE TABLE IF NOT EXISTS inspire_cat.inspire_sch.t (a INT)",
    "insert into `inspire_cat`.`inspire_sch`.`t` select 1",
    "DROP VIEW IF EXISTS `inspire_cat`.`inspire_sch`.`v`",
    "MERGE INTO inspire_cat.inspire_sch.t USING sales.crm.orders s ON 1=1 WHEN MATCHED THEN UPDATE SET a = 1",
    "CREATE OR REPLACE TEMP VIEW tmp_v AS SELECT * FROM sales.crm.orders",
    "SELECT * FROM sales.crm.orders",
    "WITH c AS (SELECT 1) SELECT * FROM c",
    "SHOW TABLES IN sales.crm",
    "DESCRIBE sales.crm.orders",
])
def test_inspire_write_and_reads_pass(ns, sql):
    engine = Engine()
    ns["InspireWriteGuardSpark"](engine, DB).sql(sql)
    assert engine.ran == [sql]
