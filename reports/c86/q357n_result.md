# q357n: REQ-357 (High)
On dev already: inspire_note_value_fact + purpose='training' whole-table read (REQ-357), Discover drops a use case whose driver or measure holds one distinct value (REQ-374); 52 unit tests pass on dev (earlier result q357, 744cdc83a). Missing: the live walk (never run). No code change needed.
Build: v1.6.2-rc.7 dry-run release from origin/dev f3d5c064c, built with wheels via pypi-proxy, leak scan 0 hits.
REQ-357 1440x900 BLOCKED not walked yet: installer run 1065527123954796 on my-aws (scratch App inspire-c98-q357n, catalog amr_ali_cat) still installing.
REQ-357 1280x800 BLOCKED not walked yet: same install.
Created and to delete before DONE (D-33): App inspire-c98-q357n, workspace folder c98q357n, schema in amr_ali_cat.
Next: when the install ends SUCCESS, load a table with one unitPrice per product (6 products), run Discover and a whole-data MVP build on the scratch App, check the App says the data fact (or reports/ranks the 6 products) at both viewports, screenshot REQ-357, delete the App.
WAITING 1065527123954796 my-aws on SUCCESS: confirm served asset hash = build, walk REQ-357 at 1440x900 and 1280x800 (Discover then whole-data build; submit each run, never wait over 5 min), screenshots named REQ-357, then delete App inspire-c98-q357n
