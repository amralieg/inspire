import pytest

LAYOUTS = ("decision_queue", "forecast_cockpit", "dashboard", "agent_chat")


def _shown(agent_ns, layout):
    return agent_ns["IMPLEMENT_NAV_LABELS"][agent_ns["implement_app_mode"](layout)]


def test_removing_performance_on_a_forecast_app_removes_accuracy_the_screen_the_app_shows(agent_ns):
    assert agent_ns["implement_app_removals"]("Remove the Performance page", "forecast_cockpit") == (["performance"], ["Accuracy"], [], [])


@pytest.mark.parametrize("layout", LAYOUTS)
def test_the_generic_performance_name_removes_the_performance_screen_on_every_layout_and_names_its_shown_label(agent_ns, layout):
    _work, performance = _shown(agent_ns, layout)
    assert agent_ns["implement_app_removals"]("Remove the Performance page", layout) == (["performance"], [performance], [], [])


@pytest.mark.parametrize("layout", LAYOUTS)
def test_a_refused_work_name_names_the_screen_as_the_app_shows_it(agent_ns, layout):
    work, _performance = _shown(agent_ns, layout)
    ids, labels, sections, notes = agent_ns["implement_app_removals"]("Remove the Work page", layout)
    assert (ids, labels, sections) == ([], [], [])
    assert len(notes) == 1 and notes[0].startswith(f"{work} is the "), notes


def test_removing_accuracy_by_its_shown_name_still_removes_the_same_screen_and_leaves_runs_on(agent_ns):
    assert agent_ns["implement_app_removals"]("Remove the Accuracy page", "forecast_cockpit") == (["performance"], ["Accuracy"], [], [])
    ids, _labels, _sections, _notes = agent_ns["implement_app_removals"]("Remove the Performance page", "forecast_cockpit")
    assert "runs" not in ids
