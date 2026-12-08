"""REQ-811: use case ids are AIxxxUCyyy (run number, use case number); the run number is unique across runs in one Inspire database."""
import logging
import re


class FakeRunSeqSpark:
    """Just the __inspire_run_seq table: the claim MERGE inserts max+1 for a new run_key, the SELECT reads it back."""
    rows = {}

    def __init__(self, rows):
        self.rows = rows

    def sql(self, text):
        out = []
        if text.startswith("MERGE INTO"):
            key = re.search(r"SELECT '([^']*)' AS run_key", text).group(1)
            self.rows.setdefault(key, max(self.rows.values(), default=0) + 1)
        elif text.startswith("SELECT run_seq"):
            key = re.search(r"run_key = '([^']*)'", text).group(1)
            out = [{"run_seq": self.rows[key]}]
        return type("R", (), {"collect": lambda self_: out})()


def _run(ns, rows, session_id, plan=None):
    writer = ns["AtomicWriter"].__new__(ns["AtomicWriter"])
    writer.enabled, writer.spark, writer.session_id, writer.run_plan = True, FakeRunSeqSpark(rows), session_id, plan
    writer.inspire_database = "main.inspire"
    inspire = ns["DatabricksInspire"].__new__(ns["DatabricksInspire"])
    inspire.logger, inspire.atomic_writer = logging.getLogger("req811"), writer
    return inspire


def test_ids_are_run_number_then_use_case_number_in_run_order(agent_ns):
    inspire = _run(agent_ns, {}, 11)
    out = inspire._number_by_domain([{"Business Domain": "A"}, {"Business Domain": "B"}, {"Business Domain": "A"}])
    assert [u["No"] for u in out] == ["AI001UC001", "AI001UC002", "AI001UC003"]
    assert [u["Business Domain"] for u in out] == ["A", "A", "B"]
    assert agent_ns["inspire_use_case_id"](7, 25) == "AI007UC025"
    assert agent_ns["inspire_use_case_id"](1000, 1) == "AI1000UC001"


def test_two_runs_never_share_a_run_number_and_a_restart_keeps_its_own(agent_ns):
    rows = {}
    first, second = _run(agent_ns, rows, 11), _run(agent_ns, rows, 12)
    a = first._number_by_domain([{"x": 1}])[0]["No"]
    b = second._number_by_domain([{"x": 1}])[0]["No"]
    assert (a, b) == ("AI001UC001", "AI002UC001")
    assert _run(agent_ns, rows, 11)._number_by_domain([{"x": 1}])[0]["No"] == a


def test_old_ids_stay_as_they_are_and_both_forms_parse(agent_ns):
    parse, show = agent_ns["inspire_parse_use_case_id"], agent_ns["inspire_display_use_case_id"]
    assert parse("AI001UC025") == parse("AI01-UC25") == parse("N01-U25") == (1, 25)
    assert parse("AI01-UC02") == (1, 2) and parse("N03-U07") == (3, 7)
    assert show("AI001UC025") == "AI001UC025" and show("AI01-UC02") == "AI01-UC02"
    assert show("N01-U02") == "AI01-UC02"
    assert parse("AI001UC") is None
    saved = {"domains": [{"domain_name": "d", "use_cases": [{"No": "AI01-UC01"}, {"No": "AI001UC001"}]}]}
    fresh = {"domains": [{"domain_name": "d", "use_cases": [{"No": "AI001UC001", "new": 1}]}]}
    merged = agent_ns["inspire_merge_plan_results"](saved, fresh, 1)
    assert [u["No"] for u in merged["domains"][0]["use_cases"]] == ["AI01-UC01", "AI001UC001"]
