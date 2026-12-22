import json

from req243_label_routing_test import ORDERS, SCOPE, use_case


def _name_carries_label(ns, ensure):
    ns["INSPIRE_TABLE_SCOPES"].clear()
    ns["INSPIRE_TABLE_SCOPES"].update(ns["parse_table_scopes"](json.dumps(SCOPE)))
    try:
        ucs = [use_case("Realign Supplier Territories")]
        ensure(ucs, label="Japan US")
        return "Japan US" in ucs[0]["Name"] and ns["name_fits_rule"](ucs[0]["Name"], "Japan US")
    finally:
        ns["INSPIRE_TABLE_SCOPES"].clear()


def test_req243_must_keep_the_real_writer_puts_a_short_label_into_the_name(agent_ns):
    assert _name_carries_label(agent_ns, agent_ns["ensure_data_filter_labels"]) is True


def test_req243_must_fail_a_writer_that_leaves_the_label_only_in_the_statement_is_caught(agent_ns):
    def statement_only(ucs, label=""):
        for uc in ucs:
            uc["Statement"] = f"{label}: {uc.get('Statement', '')}"
        return {}

    assert _name_carries_label(agent_ns, statement_only) is False
