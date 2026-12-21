"""D-COV-1A (REQ-413): Table Election keeps transactional tables primary, every master or reference table reachable through the FK graph
rides along as context within the column budget, and no business table is silently dropped. Runs the real planner and gate paths."""
from req413_table_coverage_test import (  # noqa: F401  (fixtures come from conftest)
    test_a_master_with_no_join_path_gets_one_standalone_retry_and_is_never_silently_dropped as test_dcov1a_no_business_table_is_silently_dropped,
    test_a_reference_table_rides_along_as_context_inside_the_budget as test_dcov1a_reference_table_rides_along_inside_the_budget,
    test_bakehouse_every_business_table_is_a_primary_or_context_of_a_join_group as test_dcov1a_every_business_table_is_primary_or_context,
)
