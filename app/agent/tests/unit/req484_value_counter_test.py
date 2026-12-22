from fx84_value_counter_test import _basis, _counter, _week


def test_req484_a_1m_value_prices_each_resolved_case_counts_value_saved_per_user_and_gamifies_it():
    rows = [{"mine_n": 250, "team_n": 900, "weeks": ",".join(_week(o) for o in (0, -1, -2))}]
    out = _counter(basis=_basis(amount=1000000.0, cases_per_year=2000.0), rows=rows).call()
    assert out["shown"] is True and out["amount"] == 1000000.0
    assert out["per_case"] == 500.0
    assert out["mine"] == {"cases": 250, "value": 125000.0}
    assert out["team"] == {"cases": 900, "value": 450000.0}
    assert out["streak_weeks"] == 3
    assert out["badges"] and out["next_badge"]


def test_req484_another_user_gets_their_own_counter():
    rows = [{"mine_n": 2, "team_n": 900, "weeks": ""}]
    out = _counter(basis=_basis(amount=1000000.0, cases_per_year=2000.0), rows=rows).call(email="other@example.com")
    assert out["mine"] == {"cases": 2, "value": 1000.0}
