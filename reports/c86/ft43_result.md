REQ-548 ON-DEV d33f902ac, 374b00e87, 1ddbf7f89 (Omnigent-measured dark tokens, contrast rules). Test: c23Theme + c25Theme + ui/c24DarkTheme = 7 tests, 7 pass at dev ba73e79be. Live walk + Amr look still pending (later walk builder).
REQ-552 ON-DEV 332e3ad67 (Settings option ticked by default, persists, changes computed value). Test: ui/c24RoiTune 3 pass (incl. REQ-780: no ROI box). ROI box part SUPERSEDED by REQ-780 (Amr: remove it from the app).
REQ-553 ON-DEV f786db130 + f0eb6568f (header AI status ready/working/unavailable). Test: ui/c24AiStatusNudge 4 pass. Note: 348aff75f (header counts wizard and focus model routes) is NOT an ancestor of dev; the row's tested behaviour is on dev, that extra is not.
REQ-554 ON-DEV f786db130 (next-build nudge opens highest-value unbuilt use case). Test: ui/c24AiStatusNudge 2 nudge tests pass.
REQ-555 ON-DEV 0c744c461 (group ticks, ID cell links to use case), 9b208eabb/b55b03bf9 (34-column export). Test: ui/c24ExcelGroups 6 pass.
Runs: 3 files per run (13/13 pass; theme 7/7). No code changed; no Apps/jobs created, nothing to clean up (D-33).
DONE 458f6bff3
