"""D-CAP-4B (Amr): no per-table share cap (REQ-413 R5 dropped). However many use cases lean on one table, the coverage
readout keeps every one of them and never trims, flags or caps the table; only a table no use case uses is named."""
import logging

from req413_table_coverage_test import BAKE_TX, BAKE_MASTERS, _bakehouse, _fqtn, _obj, _uc  # noqa: F401


def test_dcap4b_one_table_used_by_every_use_case_is_not_capped(agent_ns, caplog):
    details = _bakehouse()
    obj = _obj(agent_ns)
    hub = _fqtn("bakehouse", "sales_transactions")
    ucs = [_uc([hub], name=f"Use case {i}") for i in range(40)]
    with caplog.at_level(logging.INFO, logger="req413_table_coverage"):
        reasons = obj._record_table_coverage(details, ucs)
    assert len(ucs) == 40 and all(hub in uc["Tables Involved"] for uc in ucs), "no use case loses the table"
    assert hub not in reasons, "the dominant table is not reported as a problem"
    assert set(reasons) == {_fqtn("bakehouse", t) for t in (BAKE_TX | BAKE_MASTERS) - {"sales_transactions"}}
    assert obj.processing_honesty["table_coverage"]["used"] == 1
    assert "cap" not in caplog.text.lower() and "share" not in caplog.text.lower()


def test_dcap4b_no_share_cap_setting_exists(agent_ns):
    import re
    names = [k for k in agent_ns if re.search(r"(TABLE|PER_TABLE).*(SHARE|CAP)|(SHARE|CAP).*PER_TABLE", k, re.I)]
    assert names == [], f"a per-table share cap constant came back: {names}"
