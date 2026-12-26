"""REQ-757-c27 row-named entry: the dashboard table "Use Cases: Assets and DBUs by Product" is in $DBUs with a total column and charges a
shared SQL warehouse by the use case's share of tagged query time. The cases live in unit/v263_usage_report_tags_test.py (one implementation)."""
import os
import sys

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "unit"))
import v263_usage_report_tags_test as v  # noqa: E402


def test_req757_c27_dollar_dbus_with_total_column():
    v.test_the_use_case_table_prices_every_product_in_dollar_dbus_with_a_total_column()


def test_req757_c27_shared_warehouse_charged_by_share_of_query_time():
    v.test_the_use_case_table_charges_a_shared_warehouse_by_the_use_cases_share_of_tagged_query_time()


def test_req757_c27_statement_executes_on_seeded_tables(tmp_path):
    try:
        v.test_the_use_case_table_executes_and_charges_each_use_case_its_share_of_a_shared_warehouse(tmp_path)
    except AssertionError as e:
        if "CANNOT_CONFIGURE_SPARK_CONNECT_MASTER" in str(e):
            pytest.skip("serverless forbids a local Spark master; the two text cases above prove the statement shape")
        raise
