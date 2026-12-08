"""C47-WALK-B1 D-AMR-04: a time-series use case emits `period_grain` beside `min_periods`, so the Build gate can compare history needed with held."""
from v120_genie_support import build_inspire, make_uc


def _widgets(agent_ns, technique, cadence):
    inst = build_inspire(agent_ns)
    uc = make_uc(**{"Analytics Technique": technique, "elite_assessment": {"cadence": cadence}})
    return {w["name"]: w["default"] for w in inst._genie_core_widgets(inst._genie_notebook_spec(uc))}


def test_a_period_counting_use_case_emits_the_grain_of_its_cadence_beside_min_periods(agent_ns):
    for cadence, grain in (("Monthly review", "month"), ("Weekly", "week"), ("Daily", "day"), ("Quarterly", "quarter"), ("Annual", "year")):
        widgets = _widgets(agent_ns, "Trend Analysis", cadence)
        assert (widgets["min_periods"], widgets.get("period_grain")) == ("2", grain), (cadence, widgets)


def test_no_grain_without_min_periods_or_without_a_known_cadence(agent_ns):
    assert "period_grain" not in _widgets(agent_ns, "Classification", "Monthly")
    assert "period_grain" not in _widgets(agent_ns, "Trend Analysis", "when needed")
