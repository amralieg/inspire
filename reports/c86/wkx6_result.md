# wkx6 result (live-walk REQ-522, 531, 549, 595b, 604, 617, 642, 643 on my-aws)
Build: origin/dev e5168e3f0, release v1.6.2-rc.7 built locally with the shared assets tar, installed through the workspace installer (installer run 733269068489012 SUCCESS) as scratch App inspire-c98-wkx6 on my-aws, https://inspire-c98-wkx6-7474654331476930.aws.databricksapps.com. The App did not exist before, so no job of its service principal was running.
INSTALL PASS probe run 224459935679241: served asset index-D7awpZvy.js equals the built frontend/dist index in inspire-app.zip; /api/defaults 200, agentVersion v1.6.2-rc.7, envSkipsSetupWizard true (autoSetup true).
Fixtures (neutral): schema c98_wkx6_fx (7 tables plus 30 long-named lookup tables), c98_wkx6_noapp (1 table the App cannot read); schemas c98_wkx6_inst and c98_wkx6_stage in amr_ali_cat.
Wave 1 walks submitted (new walker app/scripts/live_walk/walkwkx6.mjs): choose path desktop with launch run 138777426037294, laptop run 233253049494463.
Not yet walked: REQ-531, REQ-549, REQ-595b (need the discovery run to finish), REQ-643 find path (wave 2).
WAITING 138777426037294 wave 1 results (REQ-522, 604, 617, 642), then wave 2 find path (REQ-643), then review/docs/MVP walks on the launched session
