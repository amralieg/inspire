# g1469c (REQ-1469)

InspireOutcome (formula names value_at_stake itself): root cause: the pre-run formula check (REQ-1470) only caught a missing or non-text VALUE_AT_STAKE_FORMULA, so a literal formula with a {value_at_stake} amount launched and stopped with InspireOutcomeMissing (my-aws run 84160736831873). Fix: implement_value_formula_problems also refuses it before any run, with the rule text for Genie. Test: app/agent/tests/unit/v215_outcome_contract_test.py::test_a_formula_that_names_value_at_stake_itself_is_refused_before_any_run (fails on dev, passes now). Notebooks regenerated, both copies identical. Run id: pending.
UNRESOLVED_COLUMN: not yet reproduced; scan of failed readiness/preview runs on my-aws, my-gcp, my-uae found none so far. Prior builder q1469ns traced 3 to walk-induced group_by=id.
INSUFFICIENT_PERMISSIONS: not reproduced; prior builder q1469ns found 0 (walk ACL and fixture infra only).
