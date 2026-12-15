# walkrecords2 result
Branch scratch/c86_walkrecords2 (from scratch/c86_walkrecords1 715d299d2). App inspire-c87-walkrec1 on my-gcp.
C86-VALUE-RECORDS0 locator root cause 1: "Open the demo" lives on the Start page (#/start), the walk opened "/" (landing). Fixed route; fail-first test app/scripts/live_walk/test/walkrecords0.test.mjs.
C86-VALUE-RECORDS0 demo path (run 80066187665579, both viewports): demo opens (Review, 17 use cases) but the demo is read-only by design (no row checkboxes, no editable value box), so it cannot reach Calculate value: not an App bug.
Root cause 2: walk 223373244291113 on the real session 1797370463314915692: rows are already valued, so the control is the row's "Edit value" box then Recalculate, not a "Calculate value" button; locator fixed.
Same wrong-route class (not my row, not touched): app/scripts/live_walk/walkc65006.mjs:5 uses '/#/choose', which is not a route (landing shows).
WAITING run 325245082467337 next: read SEEN lines, record the row, clean up
