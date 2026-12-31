"""REQ-268 (ALREADY-ON-DEV, row-named): every object the App reads is granted to the App audience/principal, and the grant is repeated
after a Genie or dashboard publish rewrites the views. Re-runs the real grant path tests of rc2a_user_app_grant_test."""
import os
import sys

TESTS = os.path.dirname(os.path.abspath(__file__))
if TESTS not in sys.path:
    sys.path.insert(0, TESTS)

from rc2a_user_app_grant_test import (  # noqa: E402,F401
    test_every_audience_principal_is_granted_the_full_source_needs_on_each_scope_view,
    test_a_genie_or_dashboard_publish_grants_a_user_app_audience_again_on_the_views_it_rewrote,
    test_a_service_principal_app_is_granted_its_own_views_again_through_its_client_id,
    test_regrant_after_publish_grants_the_audience_again_once_a_genie_space_or_dashboard_published_views,
    test_a_hold_mode_build_regrants_after_its_second_publish_pass,
    test_the_reasons_view_is_granted_to_the_same_principal_through_the_same_path,
)
