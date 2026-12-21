"""D-BETA-3A (Amr): use Beta AI functions behind a per-workspace probe with an ai_query fallback (REQ-415).
Row-named entry point: runs the real probe path of req415_ai_function_probe_test (stubbed workspace, no network)."""
from req415_ai_function_probe_test import (  # noqa: F401  (ns and fresh are fixtures the imported tests need)
    ns,
    fresh,
    test_the_cache_is_per_workspace as test_dbeta3a_the_probe_result_is_cached_per_workspace,
    test_a_not_enabled_or_region_answer_is_unavailable as test_dbeta3a_an_unavailable_function_falls_back_to_ai_query,
    test_the_log_line_names_the_calls_their_cost_and_what_falls_back as test_dbeta3a_the_log_names_what_falls_back_to_ai_query,
    test_the_probe_is_called_at_startup_so_it_has_a_real_call_site as test_dbeta3a_the_probe_has_a_real_call_site,
)
