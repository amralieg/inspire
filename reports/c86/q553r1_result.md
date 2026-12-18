REQ-553 on origin/dev 4b8715de2: the header AI status (ready / working / unavailable) landed as 41b60dbc6 (merge 579da1100, tests afec61001 app/frontend/test/ui/c24AiStatusNudge.ui.test.mjs). Ledger row 894 still says BUILDING, so the row is stale: no code change needed.
Note: commits tagged REQ-553 on dev (f786db130, f0eb6568f, 812112946, 359356811, b017881f0) are the REQ-554 next-build nudge, not this row. app/frontend/test/headerNudge.test.mjs passes 3/3 locally.
Live walk (q553r1): the q553 builder's session and build were lost with its Arclet; reinstalling dev build v1.6.2-rc.5 (4b8715d) as scratch App inspire-c98-q553 on my-aws (catalog amr_ali_cat).
WAITING none my-aws installer run in progress, next: walk the header AI status at 1440x900 and 1280x800
