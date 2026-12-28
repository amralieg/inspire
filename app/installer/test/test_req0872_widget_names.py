"""REQ-0872: a harness that passes the old data-catalog widget name (02_data_catalogs_inspire_may_read) to a build that names it
99_advanced_... must still reach the installer's pick. The installer holds both names; the check below runs on a planted
planner that knows only the current name (caught) and on the real `_data_widget` (kept)."""
import types

import support

setup = support.load_setup()

OLD = "02_data_catalogs_inspire_may_read"
NEW = "99_advanced_data_catalogs_inspire_may_read"


def _widgets(name):
    return support.FakeWidgets({name: {"kind": "multiselect", "value": "sales", "choices": ["sales"], "label": ""}})


def name_violations(find):
    """Violations when a lookup does not find the widget under either name."""
    found = []
    for name in (OLD, NEW):
        setup.dbutils = types.SimpleNamespace(widgets=_widgets(name))
        if find() != name:
            found.append(f"widget {name} not found")
    return found


def test_planted_lookup_that_knows_only_the_current_name_is_caught():
    def only_current():
        return NEW if setup._widget_text(NEW) is not None else None
    saved = getattr(setup, "dbutils", None)
    try:
        assert name_violations(only_current) == [f"widget {OLD} not found"]
    finally:
        setup.dbutils = saved


def test_real_data_widget_finds_both_the_old_and_the_current_name():
    saved = getattr(setup, "dbutils", None)
    try:
        assert name_violations(setup._data_widget) == []
    finally:
        setup.dbutils = saved
