"""REQ-147: a zero-exception N01-U01 build must publish. The live failure: charts by_age and by_rule gave every group 0 at the default
filters, the validator sent them back for 3 Genie rounds and the App was never published. The real shell check must accept the flat
zero charts when the whole scope has no stake exception, and must still refuse them when the scope has one."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from rc2_zero_chart_test import CURRENCY, PLAIN_STAKE, TESTED, _page, _problems, _ranks_nothing, _shape  # noqa: E402


def test_req147_zero_exception_app_publishes_with_flat_zero_charts(tmp_path):
    for n, stake in enumerate((PLAIN_STAKE, CURRENCY)):
        (tmp_path / str(n)).mkdir()
        page = _page([stake, TESTED])
        assert _ranks_nothing(_problems(tmp_path / str(n), page, _shape(page, unfiltered_money=0.0))) == []


def test_req147_flat_zero_charts_still_refused_when_the_scope_has_an_exception(tmp_path):
    page = _page([PLAIN_STAKE, TESTED])
    assert len(_ranks_nothing(_problems(tmp_path, page, _shape(page, unfiltered_money=7.0)))) == 3
