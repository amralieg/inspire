import json

import pytest

TABLE = "inspire_kinds_rc7._inspire.sales_transactions"
DATABASE = "inspire_kinds_rc7._inspire"
SCOPE_COLUMNS = ["transactionID", "customerID", "product", "totalPrice"]


@pytest.fixture
def scoped(agent_ns):
    text = json.dumps({TABLE: {"columns": SCOPE_COLUMNS, "rows": []}})
    agent_ns["INSPIRE_TABLE_SCOPES"].clear()
    agent_ns["INSPIRE_TABLE_SCOPES"].update(agent_ns["parse_table_scopes"](text, DATABASE))
    yield agent_ns
    agent_ns["INSPIRE_TABLE_SCOPES"].clear()


def accepts_lower_case(check):
    try:
        check(TABLE, ["totalprice", "transactionid"])
    except ValueError:
        return False
    return True


def test_req284_planted_case_sensitive_check_is_caught(scoped):
    def case_sensitive(name, columns):
        outside = [c for c in columns if c not in SCOPE_COLUMNS]
        if outside:
            raise ValueError(f"the read uses {', '.join(outside)}, which is outside the Table Scope")

    assert not accepts_lower_case(case_sensitive)


def test_req284_kept_real_check_accepts_lower_case_and_still_refuses_outside(scoped):
    assert accepts_lower_case(scoped["assert_scope_columns"])
    with pytest.raises(ValueError, match="outside the Table Scope"):
        scoped["assert_scope_columns"](TABLE, ["totalprice", "cardNumber"])
