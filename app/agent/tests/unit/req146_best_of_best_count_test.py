"""REQ-146: the Best-of-Best reason names the same use-case count the Review and the CSV hold, never a smaller one."""
from _agentload import agent_source  # noqa: F401
from v120_artifacts_support import make_inspire
from v130_best_of_best_test import _Schemas, _uc
from v120_docs_design_test import docs, summary  # noqa: F401


def _catalog(total, meeting):
    return [_uc(f"U{i}", bob=9.0, meets_quality_bar="Y" if i < meeting else "N") for i in range(total)]


def test_the_reason_counts_the_whole_catalog_the_review_shows_not_only_the_use_cases_meeting_the_bar(agent_ns):
    obj = make_inspire(agent_ns, storage_manager=_Schemas(), user_business_domains=[])
    ucs = _catalog(14, 5)
    obj._mark_best_of_best(ucs, {})
    reasons = {uc["best_of_best_reason"] for uc in ucs if uc.get("best_of_best_reason")}
    assert reasons == {f"5 of 14 use cases meet your {obj.use_cases_quality} bar, not more than 20, so it is already the short list"}


def test_a_catalog_that_all_meets_the_bar_says_fourteen_of_fourteen(agent_ns):
    obj = make_inspire(agent_ns, storage_manager=_Schemas(), user_business_domains=[])
    ucs = _catalog(14, 14)
    obj._mark_best_of_best(ucs, {})
    assert {uc["best_of_best_reason"] for uc in ucs} == {
        f"14 of 14 use cases meet your {obj.use_cases_quality} bar, not more than 20, so it is already the short list"}
