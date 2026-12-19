REQ-251 ALREADY-ON-DEV 90f5aec72 (range-with-alternative read, not repaired) + 0eb1b9e10 (one-sided bound only; two-sided stays refused); on dev tip 6e18ce464 via merge train D 3814bbfd0.
REQ-251 ON-DEV: app/agent/tests/unit/p73_placeholder_default_test.py: 7 passed on dev; with the 'or auto' branch of normalize_genie_fill_widgets disabled in the notebook, test_an_or_auto_alternative_on_a_numeric_range_is_read_not_repaired fails (1 failed, 6 passed). Existing test covers it (must-fail and must-keep cases), so no new test and no code change.
APP: none (no code commit needed).
Live walk: NOT-WALKED (no live step needed; walk proof belongs to the coordinator).
DONE PLACEHOLDER
