"""REQ-1229 (High): an MVP App whose page reads only the result table answered 403 on /api/app ("does not list the tables it reads").
Row-named proof: runs the viewer_gate / get_app code path through the decided SEC-02 tests (fix a282031b5 / b4552de1f4)."""
from test_sec02_at1_inside_gate import (  # noqa: F401
    test_AT1_C82_403_an_mvp_app_that_lists_its_source_and_whose_page_reads_only_the_result_table_is_gated_on_the_source_not_refused,
    test_AT1_C82_403_an_unreadable_listed_source_of_an_mvp_app_is_still_refused_to_the_viewer,
    test_AT1_get_app_answers_403_with_the_rfa_before_any_page_metadata,
    test_AT1_an_empty_sources_list_fails_closed_inside_and_outside_inspire,
)
