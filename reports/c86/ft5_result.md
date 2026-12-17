# ft5 result (base origin/dev e098fb28f; no code change needed, all five rows are on dev)
REQ-811 ON-DEV 0394da2bc (AIxxxUCyyy id, run number unique per run) test app/agent/tests/unit/test_req811_ucid.py: 3 passed; exec summary and wave-chart parts of the ask: c97790876, 1712eb91d (REQ-808/809/810, not in this row's [part: ID scheme])
REQ-812 ON-DEV 4e7b891d8 + ef4ab1d44 (wave chart: dashed tier curves, bubble area by value, UCyyy leader labels) tests frontend/test/c44Wave.test.mjs: 4 passed (with c44Tier: 10/10), ui/c47ValueMapTierBands.ui.test.mjs passed
REQ-813 ON-DEV 1e0f6cac1 (tier names on the left axis, none at the right edge) test frontend/test/c44Tier.test.mjs (e) passed; ui/c47ValueMapTierBands.ui.test.mjs passed
REQ-813a ON-DEV 1e0f6cac1 + 754960000 (names Invest, Plan, Explore, Investigate top to bottom) test frontend/test/c44Tier.test.mjs (a),(e) passed
REQ-814 ON-DEV 754960000 (tier filter replaces Ultra High..Low; tier badge on every row) test frontend/test/ui/c44TierFilter.ui.test.mjs passed (3 UI tests passed across c44TierFilter + c47ValueMapTierBands, run on npm run build output)
Not run: live walk (a later walk builder does it). No App, job, alert, dashboard or Genie space created. Clone was rate-limited; seeded from a sibling clone's origin/dev.
DONE d9a81967f
