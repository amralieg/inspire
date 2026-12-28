# REQ-1067: the spend budget is $30K
import inspect
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as G

RATE = {"usd": 250, "hours": 10}


def test_total_spend_over_the_30k_budget_is_flagged():
    assert G.spend_rate(dict(RATE, total=31000)) == ["spend $31000 is over the $30000 budget"]


def test_total_spend_at_or_under_the_budget_is_not_flagged():
    assert G.spend_rate(dict(RATE, total=30000)) == []
    assert G.spend_rate(dict(RATE, total=100)) == []


def test_a_custom_budget_is_honoured():
    assert G.spend_rate(dict(RATE, total=5001, budget=5000)) == ["spend $5001 is over the $5000 budget"]
    assert G.spend_rate(dict(RATE, total=31000, budget=40000)) == []


def test_the_default_budget_is_exactly_30000():
    assert G.spend_rate(dict(RATE, total=30001)) != []
    assert G.spend_rate(dict(RATE, total=30000)) == []
    assert "d.get(\"budget\", 30000)" in inspect.getsource(G.spend_rate)
