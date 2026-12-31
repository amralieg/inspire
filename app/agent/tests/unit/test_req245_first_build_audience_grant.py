"""REQ-245: a first build's App can read its tables: the audience of a user-authorization App gets SELECT on the live view the App reads.

One implementation: the three behaviours are proved by tests/unit/rc2_fix_first_grants_test.py (real _implement_app_audience_after_share, scopes built the
way production builds them). They are re-exported here so the row has a file named after it.
"""
from rc2_fix_first_grants_test import (  # noqa: F401
    test_first_build_grants_the_audience_select_on_the_live_view_the_app_reads,
    test_first_build_grants_nothing_on_the_source_table_or_a_candidate_name,
    test_no_publish_means_no_audience_grant,
)
