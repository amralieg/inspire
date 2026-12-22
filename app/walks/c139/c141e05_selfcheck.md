c141e05 strict self-check (full scan of 123 commit-backed rows)
check (c) subject names that row only, non-merge: pass 47, fail 76
no test file in commit (check a fails): REQ-390, REQ-485, REQ-1467, REQ-1436, REQ-1443, REQ-1333, REQ-434, REQ-435, REQ-404, REQ-449-status, REQ-450-status, REQ-457/453-status, REQ-460-status, REQ-488, REQ-304, REQ-392, REQ-397, REQ-785, REQ-793
merge-only commits (check c fails): REQ-0853, REQ-0854, REQ-369
bundled commits (e.g. ee52f8716, 36b539b7a) cover several rows; splitting needs a history rewrite, which is barred (no force-push)
SELFCHECK lines: none printed; checks (a) fail-on-parent, (b) caller, (d) clauses not verified per row in the budget
rows passing (c) only: REQ-1466, REQ-478, REQ-1554, D-SL-13, REQ-428, REQ-1229, REQ-0878, REQ-0880, REQ-0886, REQ-0888, REQ-0889, REQ-0890, REQ-0813, REQ-0814, REQ-0816, REQ-0817, REQ-0819, REQ-0857, REQ-1104, REQ-1115, REQ-1118, REQ-1125, REQ-1138, REQ-1140, REQ-1143, REQ-1144, REQ-1145, REQ-1154, REQ-1185, REQ-1186, REQ-0935, REQ-0936, REQ-0940, REQ-0943, REQ-0944, REQ-0954, REQ-0958, REQ-0960, REQ-0967, REQ-0976, REQ-0983, REQ-0984, REQ-420, REQ-424, REQ-427, REQ-442, REQ-783
