# q484 result (REQ-484)
Step 1: origin/dev already satisfies the row. Value flow landed in 294c10ddc, e138e854c, 6d6f0da79, 650f86f68, b91339ce0 and 290435696 (saved 1M value reaches the App settings). shell_core.value_counter serves GET /api/value/counter.
Evidence: app/agent/tests/unit/fx84_value_basis_test.py 19 passed on origin/dev 92c9a45ed. No code change needed, so no fix commit.
Step 3 (live walk on my-adp, scratch App inspire-c98-q484): wheel build started.
