REQ-247 ALREADY-ON-DEV 6e18ce464 app/agent/tests/unit/rc2_fix_join_scope_test.py 4 passed, 0 failed (local pytest on origin/dev 6e18ce464)
Code: scope_genie_space in app/agent/agent/inspire_lib.py rewrites both join_specs left and right identifiers to the scope view (scope_source_identifier), so no join names a base table outside the Genie tables. Fail-first test for the right-side case is df87fddfe (test_join_spec_on_a_scoped_right_side_alone_is_rewritten_to_its_scope_view), added with a broken-variant red proof.
NOT-WALKED: no live walk (L-gen hard stop blocks generated-notebook runs; no code change, so no notebook or UI regeneration).
DONE 6e18ce464
