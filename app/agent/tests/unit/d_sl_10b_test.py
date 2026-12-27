"""D-SL-10B (REQ-418): Inspire itself runs as the App service principal for the App-side work: builds and launches, and every route of a page
inside Inspire (the viewer is only the recorded actor). Row-named proof through the real shell code.
Reads and lists by the person's own identity replaced the data-read half of this decision (REQ-593a, REQ-599, SEC-02); the node half
(build job created and started with the App token) is backend/test/dSL10B.test.js."""
from v164_inside_inspire_shell_test import (
    test_a_decision_on_an_sp_page_inside_inspire_is_written_as_the_app_token_with_the_viewer_recorded_as_actor as _decision_as_app,
    test_a_page_inside_inspire_shows_the_recorded_runs_and_says_why_its_job_is_not_read_or_started as _runs_say_why,
    test_every_route_of_a_page_inside_inspire_reads_as_the_app_and_never_as_the_viewer as _routes_read_as_app,
    test_the_decision_step_refuses_an_empty_app_token_before_any_read_or_write as _empty_token_refused,
)


def test_d_sl_10b_every_route_of_a_page_inside_inspire_reads_as_the_app(tmp_path):
    _routes_read_as_app(tmp_path)


def test_d_sl_10b_a_decision_is_written_with_the_app_token_and_the_viewer_is_the_actor(tmp_path):
    _decision_as_app(tmp_path)


def test_d_sl_10b_no_app_identity_means_no_write_and_no_read(tmp_path):
    _empty_token_refused(tmp_path)


def test_d_sl_10b_the_job_of_a_page_inside_inspire_is_not_started_by_the_viewer(tmp_path):
    _runs_say_why(tmp_path)
