# c135h31 walk preparation (REQ-516, REQ-790). Both rows need one finished Discover session with use cases; none exists yet (c135h30 fixing the fixture).

Run from app/ once a session id <SID> exists and WALK_APP is set to the scratch App URL (auth through the work Chrome profile, per CLAUDE.md 11.1):

    node scripts/live_walk/walk516.mjs --session <SID> --out <dir>            # viewports 1440x900 and 1280x800, shots/REQ-516_<viewport>.png
    node scripts/live_walk/walk790.mjs --session <SID> --expect-currency <CUR> --out <dir>   # shots/REQ-790_<viewport>.png

Expected values (SQL, run in the session's catalog; replace <SID>):
- REQ-516: rows shown = SELECT count(*) FROM <use_case table of run <SID>>; the page lists at least min(12, that count) `[data-use-case-row]`, each 60-200 px tall, statement clamped to 2 lines, no sideways scroll, row click opens `[data-review-reader]`.
- REQ-790: <CUR> = SELECT currency FROM <run params/settings table> WHERE run_id = <SID> (the run currency chosen on step 1 of the start wizard); `[data-run-currency]` in the value dialog must contain <CUR>, and there is no Currency combobox or select.

Status: scripts syntax-checked (node --check). Dry run against the App start page NOT done: this Arclet has no WALK_APP, no installed App to open and no Playwright (node_modules absent), and the brief forbids installing the App.
