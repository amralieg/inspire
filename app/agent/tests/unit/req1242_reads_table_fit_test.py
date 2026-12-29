import shell_sql

TABLE = "main.sales.customer_segments_out__segments"
PARTS = TABLE.split(".")


def test_req1242_the_fit_check_reads_the_companion_however_its_name_is_quoted():
    for sql in (f"SELECT 1 FROM {TABLE} s",
                f"SELECT 1 FROM `{TABLE}` s",
                f"SELECT 1 FROM `{PARTS[0]}`.`{PARTS[1]}`.`{PARTS[2]}` s",
                f"SELECT 1 FROM {' . '.join(PARTS)} s",
                f"SELECT 1 FROM /* cards */ {TABLE} s",
                f"-- note\nSELECT 1 FROM {TABLE} s",
                f"SELECT 1 FROM IDENTIFIER('{TABLE}') s"):
        assert shell_sql.reads_table_fit(sql, TABLE), sql


def test_req1242_the_fit_check_still_refuses_a_dataset_that_reads_another_table():
    for sql in (f"SELECT 1 FROM {TABLE}_v2 s",
                f"SELECT 1 FROM x.{TABLE} s",
                f"SELECT 1 FROM other.sch.tbl s -- FROM {TABLE}",
                f"SELECT '{TABLE}' AS a FROM other.sch.tbl",
                f"SELECT 1 FROM other.sch.tbl /* FROM {TABLE} */"):
        assert not shell_sql.reads_table_fit(sql, TABLE), sql
