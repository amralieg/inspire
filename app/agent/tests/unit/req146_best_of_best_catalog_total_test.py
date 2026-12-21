"""REQ-146: the Best of Best reason names the whole catalog as its denominator, never only the use cases that meet the bar.

A catalog of 14 use cases where 5 meet the bar used to read "5 of 5 use cases meet your bar", next to a CSV holding 14."""
from _agentload import agent_source  # noqa: F401
from v120_artifacts_support import make_inspire, make_uc


class _Schemas:
    def load_schema_details(self, name):
        return []


def _uc(no, meets):
    return make_uc(no, "Sales", bob_score=9.0, meets_quality_bar=meets, **{"Inspire Score": 8.0})


def test_the_short_list_reason_counts_the_whole_catalog(agent_ns):
    obj = make_inspire(agent_ns, storage_manager=_Schemas(), user_business_domains=[])

    def never(*args, **kwargs):
        raise AssertionError("a short list is not judged")

    obj._judge_elite_candidates = never
    ucs = [_uc(f"U{i}", "Y" if i < 5 else "N") for i in range(14)]
    assert obj._mark_best_of_best(ucs, {}) == []
    reason = ucs[0]["best_of_best_reason"]
    assert reason.startswith(f"5 of 14 use cases meet your {obj.use_cases_quality} bar"), reason
    assert "5 of 5" not in reason


def test_a_catalog_where_all_meet_the_bar_keeps_its_wording(agent_ns):
    obj = make_inspire(agent_ns, storage_manager=_Schemas(), user_business_domains=[])
    obj._judge_elite_candidates = lambda *a, **k: (_ for _ in ()).throw(AssertionError("no judge"))
    ucs = [_uc(f"U{i}", "Y") for i in range(3)]
    obj._mark_best_of_best(ucs, {})
    assert ucs[0]["best_of_best_reason"].startswith(f"3 of 3 use cases meet your {obj.use_cases_quality} bar")
