"""c63 lane 06 / REQ-580 pins: the rule tiers of All Tables labels and every ignore-rule kind, with no classifier call."""
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from c34_alltables_test import FQ, _details, _inspire, _names, _scope  # noqa: E402

SHAPES = {
    "customer_events": [("event_id", "bigint"), ("event_ts", "timestamp"), ("total_amount", "decimal(18,2)")],
    "country_names": [("country_id", "bigint"), ("country_label", "string")],
    "warehouse_site": [("site_id", "bigint"), ("site_name", "string"), ("opened_ts", "timestamp"), ("notes", "string"), ("owner", "string"),
                       ("region", "string"), ("phone", "string")],
}


def _shape_details():
    return [("main", "shop", t, c, ty, "") for t, cols in SHAPES.items() for c, ty in cols]


def test_8_name_free_tables_are_labelled_by_column_shape_and_default_to_master(agent_ns):
    obj = _inspire(agent_ns, "All Tables")
    (_bd, _td, _bt, _tt, _s, cats, master, transactional, reference) = _scope(obj, _shape_details())
    assert obj.classifier_calls == 0
    assert cats["main.shop.customer_events"] == "TRANSACTIONAL" and "main.shop.customer_events" in transactional
    assert cats["main.shop.country_names"] == "REFERENCE" and "main.shop.country_names" in reference
    assert cats["main.shop.warehouse_site"] == "MASTER" and "main.shop.warehouse_site" in master


@pytest.mark.parametrize("rule,gone", [({"pattern": "audit_*", "type": "prefix"}, "audit_log"),
                                       ({"pattern": "orders_tmp", "type": "exact"}, "orders_tmp"),
                                       ({"pattern": "*log", "type": "glob"}, "audit_log")])
def test_9_every_ignore_kind_leaves_only_the_named_table_out(agent_ns, rule, gone):
    obj = _inspire(agent_ns, "All Tables", ignores=[rule])
    business_details, technical_details, *_ = _scope(obj, _details())
    assert obj.classifier_calls == 0
    assert _names(technical_details) == {FQ[gone]}
    assert _names(business_details) == set(FQ.values()) - {FQ[gone]}


def test_10_the_classifier_has_one_caller_and_no_classifier_widget_exists():
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    with open(os.path.join(root, "agent", "inspire_lib.py"), encoding="utf-8") as handle:
        text = handle.read()
    assert text.count("self._filter_business_tables(") == 1  # only _resolve_table_scope reaches it
    assert text.count('dbutils.widgets.get("04_table_election")') == 1  # REQ-580: the existing election widget, no new one
