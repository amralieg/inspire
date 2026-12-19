# xreq1388 (REQ-1388), continues q1388 to q1388r4
REQ-1388 FIXED scratch/c98_xreq1388 65749d6aa origin/dev already satisfies the row: aside pointer-events-none 6df1be47a, aria-expanded toggle 347735a02, close by X/Escape/outside 8e3a0081c, close on click c5fda48ab. Named fix 5584d807a is not in the repo and is not needed. No code change, 0 lines added/removed (src, tests).
REQ-1388 PASS UI tests on dev: valueInfo.ui, c32AllRunsValueOnce.ui, c44Escape.ui 8/8 pass locally; noCompanyNames 11/11; notebook cmp and bundle clean (needed npm ci in app/backend first: express missing was a setup gap, not a defect).
REQ-1388 PASS live walk q1388r4 on v1.6.2-rc.8 (my-uae, runs 904218482630507 and 327994752234629): VALUE-01Start, CHANGE-01Start, CHANGE-Theme, CHANGE-Change PASS at 1440x900 and 1280x800, console 0, 4xx/5xx 0.
REQ-1388 NOT-WALKABLE ABOUT-01Start, ABOUT-Theme, ABOUT-Heading, ABOUT-Change (both viewports): ValueInfo renders only when value totals exist (ValueTotalsPanel.jsx totals.length>0); a fresh scratch App has none. The valueInfo and c32/c44 UI tests cover the toggle behaviour. No new App installed, so nothing to delete (D-33).
DONE 65749d6aa
