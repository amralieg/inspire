"""REQ-193 (live: N06-U02 segmentation built with the wizard defaults failed at preview with "requires one fitted model per inspire_group").

Root cause: the recommended Grouping became the group_by default, so a one-model kind (segmentation, family C) fitted per group.
Fail-first form: with the one-model default reverted the plan names a column and the spec widget default is that column, not "all"."""
import pytest
from rc2_fix_group_models_test import CANDIDATES
from v120_genie_support import build_inspire, make_uc


@pytest.mark.parametrize("technique", ["Segmentation", "Clustering"])
def test_a_wizard_default_build_of_a_one_model_kind_never_reaches_a_per_group_fit(agent_ns, technique):
    plan = agent_ns["implement_grouping_plan"](technique, CANDIDATES, "", "", ["region"], "statistics")
    assert plan["default"] == "all" and plan["one_model"] is True and "problem" not in plan
    uc = make_uc("N06-U02", **{"Analytics Technique": technique, "_implement_grouping": dict(plan)})
    widgets = {w["name"]: w.get("default") for w in build_inspire(agent_ns)._genie_core_widgets(build_inspire(agent_ns)._genie_notebook_spec(uc))}
    assert widgets.get("group_by") == "all", widgets


def test_a_person_choosing_a_column_for_a_one_model_kind_is_refused_up_front_not_at_preview(agent_ns):
    plan = agent_ns["implement_grouping_plan"]("Segmentation", CANDIDATES, "region", "", [], "person")
    assert "this use case fits one model across all of the data" in plan["problem"]
