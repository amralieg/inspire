# f1457 (REQ-1457): alert count 0 on a finished MVP
REQ-1457 ROOT-CAUSE PASS the Alert flag is not dropped (halert1, halert2 traced wizard, validator, plan and agent). The agent refuses an alert recipient who is not a workspace user ("<email> is not a user of this workspace") only at the Alert step, about 11 min into the build, after the Genie Agent and App exist; the version ends ready_with_warnings = MVP incomplete and the Alert count stays 0. The wkx4r3 walks (runs 373468679194033, 1023427896794482) filled a walk-chosen email; cause is the same, not re-proven live (the wkx4 App and its status row were deleted by D-33).
REQ-1457 ON-DEV-READY 271d370a6 app/backend/test/implementAlertRecipients.test.js (fails before: the route accepted the recipient; passes after: plan and submit answer 400 with the agent's sentence, start no job; must-keep: workspace users pass)
Fix: backend/implementRoutes.js unknownAlertRecipients (SCIM user lookup in prepareSubmission, recipients the live alert already has are kept, a failed lookup stays silent); backend/lib/inspireImplement.js alertRecipientsRefusal. Agent unchanged, so no notebook regeneration (cmp ok, bundle leaves no diff).
Closing grep: alert_recipients is read by the backend validator, wizard, agent subscribers check; the early check sits in the one route function (prepareSubmission) both plan and submit use.
Checks: noCompanyNames 11 pass; implementRoutes, implementAssetVibes, implementMvpActions 113 pass.
Lines added and removed: src 28/0, tests 59/0.
Not done: live walk with a real workspace-user recipient creating the alert (needs an installed build; the walk must pass a workspace user to --alert-email). Dashboard 0 in the same walks is not explained by this cause and was not worked. D-33: nothing created.
DONE 271d370a6
