REQ-247 ALREADY-ON-DEV 6e18ce464 app/agent/tests/unit/rc2_fix_join_scope_test.py 4 passed, 0 failed (local pytest, re-run on origin/dev 6e18ce464 in session cr247dr1)
Code: scope_genie_space in app/agent/agent/inspire_lib.py rewrites both join_specs left and right identifiers to the scope view (scope_source_identifier), so no join names a base table outside the Genie tables. Cases: base table with a held scope view passes; a table the Genie Agent does not hold still fails (must-fail); unscoped tables unchanged (must-keep); scoped right side alone rewritten (fail-first df87fddfe, added with a broken-variant red proof).
Other join-spec sites checked (implement check at the join_specs loop, table pruning in the c29_partial2 helper): both read the identifiers after scoping, no further site names a base table outside the space.
NOT-WALKED: no live walk (L-gen hard stop blocks generated-notebook runs); no code change, so no notebook or UI regeneration.
No App, job, alert, dashboard or Genie space created (D-33).
DONE 6e18ce464
