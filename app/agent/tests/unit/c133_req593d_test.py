"""REQ-593d: the job profiles only tables the person's own token can read (the list the App hands over); a table off the list is never read.
Row-named proof through the real DeepEvidence read path; the fix is on dev (1618cf5a1, 246f1e650)."""
import pytest

from req593e_readable_tables_test import _deep


def test_req593d_a_table_off_the_readable_list_is_never_read_and_a_listed_one_is(agent_ns):
    try:
        deep = _deep(agent_ns, '["main.s.orders"]')
        assert deep.is_policied("main.s.secret")
        with pytest.raises(agent_ns["DeepEvidencePolicied"]):
            deep._read("row_count", "main.s.secret", "SELECT COUNT(*) FROM main.s.secret")
        assert deep.spark.statements == [], "no statement reached the warehouse for the unreadable table"
        assert not deep.is_policied("MAIN.S.Orders"), "a listed table is read as before"
    finally:
        agent_ns["READABLE_TABLES"]["names"] = None
