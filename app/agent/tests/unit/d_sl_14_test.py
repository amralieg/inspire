"""D-SL-14 (REQ-418): a per-user use-case page inside Inspire: "Always the App (as built)". The page reads and writes as the App, the viewer
is the recorded actor, and a page's own settings must hold together. Row-named proof through the real shell code."""
from v164_inside_inspire_shell_test import (
    test_a_decision_on_an_sp_page_inside_inspire_is_written_as_the_app_token_with_the_viewer_recorded_as_actor as _written_as_app,
    test_a_regular_per_user_app_keeps_runs_freshness_and_refresh_through_its_own_service_principal as _regular_app_unchanged,
    test_every_route_of_a_page_inside_inspire_reads_as_the_app_and_never_as_the_viewer as _reads_as_app,
    test_inspire_records_a_decision_for_a_page_inside_it_as_the_app_and_records_the_viewer_as_actor as _records_actor,
)


def test_d_sl_14_a_page_inside_inspire_reads_as_the_app_never_as_the_viewer(tmp_path):
    _reads_as_app(tmp_path)


def test_d_sl_14_a_decision_is_recorded_as_the_app_with_the_viewer_as_actor(tmp_path):
    for step, check in (("records", _records_actor), ("token", _written_as_app)):
        folder = tmp_path / step
        folder.mkdir()
        check(folder)


def test_d_sl_14_a_page_that_is_an_app_of_its_own_is_not_changed_by_the_rule(tmp_path):
    _regular_app_unchanged(tmp_path)
