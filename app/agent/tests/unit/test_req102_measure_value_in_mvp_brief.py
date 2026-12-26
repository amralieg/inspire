import pytest


@pytest.fixture
def brief(agent_ns):
    return agent_ns["implement_money_brief"]


def test_fixed_amount_is_the_money_of_each_record(brief):
    text = brief({"rule": "losses", "value": {"method": "fixed", "amount": 120, "currency": "USD"}})
    assert "120.0" in text and "every money total sums" in text


def test_data_column_is_the_money_of_each_record(brief):
    text = brief({"rule": "losses", "value": {"method": "column", "column": "deal_size", "currency": "USD"}})
    assert "CAST(`deal_size` AS DOUBLE)" in text or "deal_size" in text
    assert "every money total sums" in text


def test_equation_over_columns_is_the_money_of_each_record(brief):
    text = brief({"rule": "net", "value": {"method": "equation", "expression": "quantity * unit_price - discount", "currency": "USD"}})
    assert "quantity" in text and "unit_price" in text and "discount" in text
    assert "every money total sums" in text


def test_no_value_keeps_the_old_brief(brief):
    assert "every money total sums" not in brief({"rule": "losses"})
