"""REQ-067 (PRESENT): the Genie money figure equals the App's KPI total for the same filters, each currency apart.

must-keep: the real shell_sql.genie_money_query reads the same closed-period / NULL-date rule as kpi_query.
must-fail: a stub of shell_sql whose genie_money_query reads the raw dataset rows (no window, no NULL-date rule) disagrees with the KPI,
so the comparison can fail; a Genie figure from that stub is exactly the REQ-067 defect."""
import types

import req067_genie_total_matches_kpi_test as row


def _totals(module):
    expression, source, by = module.genie_money_query(row.base.PAGE, row.base.PAGE["kpis"][0])
    rows = row.base._run(f"SELECT {by} AS currency, {expression} AS value FROM ({source}) GROUP BY {by}")
    return {r["currency"]: r["value"] for r in rows}


def _raw_genie_stub():
    stub = types.SimpleNamespace(**{k: v for k, v in vars(row.shell_sql).items() if not k.startswith("__")})

    def raw_genie_money_query(page, kpi):
        real = row.shell_sql
        dataset = real._dataset(page, kpi["dataset"])
        return kpi["expression"], f"SELECT * FROM ({dataset}) AS raw", real.quote(real.money_currency_column(page, kpi))
    stub.genie_money_query = raw_genie_money_query
    return stub


def test_req067_must_keep_the_real_genie_total_equals_the_kpi_total_per_currency():
    kpi, genie = row._with_stray_rows(lambda: (row._kpi_totals(), _totals(row.shell_sql)))
    assert kpi == genie == {"AED": 135.0, "USD": 50.0}


def test_req067_must_fail_a_genie_read_that_skips_the_window_and_null_date_rule_differs_from_the_kpi():
    kpi, genie = row._with_stray_rows(lambda: (row._kpi_totals(), _totals(_raw_genie_stub())))
    assert genie != kpi, "the planted raw read must disagree with the KPI, or this check could never fail"
    assert genie["AED"] == 1835.0 and genie["USD"] == 850.0
