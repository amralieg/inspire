# yreq432 result (REQ-432)

REQ-432 PASS 3814bbfd0 origin/dev already satisfies the row; no code change on this branch. Feature commits reachable from origin/dev: b43f0b5f7 (value per year on the card, Calculate dialog sharing the wizard's Value at stake questions, estimate endpoint), 17564b9ef (fail-first tests), 698c57504, 5b10dbcf6, aac7bb5f6, e1bda7ba9, 612f43ff3, 020657e9c. Walk spec app/scripts/live_walk/walk432.mjs is on dev.
Live proof (earlier brief q432r3, branch c98_q432r3, commit e69012848): build v1.6.2-rc.9 (dev 92c9a45ed) on my-aws, installer run 264976778439866, walk run 657435236503455. Card read "GROW REVENUE / $263K / Per year" and the Calculate / Recalculate dialog opened at step 1 of 7, at 1440x900 and 1280x800, 0 console errors, no 4xx/5xx, screenshots q432r3_REQ-432_*.png.
Not re-walked: dev has moved since 92c9a45ed (34 files in frontend/backend). The only change in a REQ-432 file is CalculateValueDialog.jsx (the market-factors step always renders StepMacro). A new install on current dev 3814bbfd0 was not run in this session.
Wording: the literal "(estimated)" in the ask is shown as "Provisional estimate" / "Reviewed calculation" since REQ-497 (valueLabels.js statusLabel), a later decided row.
Code: 0 lines added and 0 removed (src, tests). Resources created: none, so nothing to delete (D-33).
Not worked on: a fresh install and walk of current dev; a card in the provisional-estimate state.
DONE 3814bbfd0
