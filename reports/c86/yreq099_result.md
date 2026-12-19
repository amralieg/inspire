# yreq099 result (REQ-099)
Earlier briefs wmvp2r6sr5 and wmvp2r6sr4 only walked the MVP App Saves (money rule, plan, review, scenarios; already busy on dev, tests exist) and ended BLOCKED on fixtures. The Value at stake Edit panel, named in the row's evidence (Amr's screenshot), was never covered.
Root cause: app/frontend/src/components/ValueEditPanel.jsx "Save" (manual value) was a plain button over an async write: no spinner, no busy text, pressable twice. Fix: it uses the shared SaveButton with a busy flag (spinner, "Saving…", disabled, one write). Closing grep: every other async Save site on dev (SaveButton users, money rule, scenarios, forecast override, approve reason, drawer actions, name editor, scope settings) already shows busy; remaining plain "Save" buttons (DomainsStep Save name, Views Save view) are synchronous local state, no write to wait for.
Test: c33ValueEditPanel.ui.test.mjs new test "REQ-099 ... Saving… ... one write on a double click" (support: putDelay option in valueWizardSupport.mjs). Before the fix: 7 pass, 1 fail (TimeoutError, no [data-saving]). After: 8 pass, 0 fail. noCompanyNames 11 pass, notebook cmp ok, bundle-agent-notebook no diff, npm run build done (dist committed).
Lines: src +8/-3 (ValueEditPanel.jsx), tests +27/-3.
REQ-099 FIXED ebfd34d49 (branch scratch/c98_yreq099) test proof; node suites on GitHub CI for the pushed branch are the coordinator's check (serverless node CI is on hold, D-G13-14).
REQ-099 NOT-WALKABLE live: a walk needs an installed build with a completed run holding a saved value; two earlier builders spent a day on that fixture and the passing fail-first UI test (real browser, 1280x800) is the proof.
D-33: nothing created (no App, job, dashboard, alert or Genie space).
DONE ebfd34d49
