# walk616f result (REQ-616, partial)
Build: origin/dev c048bab06, release v1.6.2 built from committed dist (assets reused from a same-notebook build), installed through the workspace installer (run 775408115617959 SUCCESS) as scratch App inspire-c87-walk616f on my-gcp. Wizard-skip (/api/defaults) and served asset hash NOT captured: the probe run had not finished at budget end.
REQ-616-WIZ PASS 1440x900 and 1280x800: walk616_wizard, 3 PASS rows each, 0 FAIL (runs submitted 213349Z, 213434Z).
REQ-616-OWN FAIL 1440x900 and 1280x800: walk616_own 25 PASS, 1 FAIL (O03_pick_profile, profile card pick) at both viewports; cause not yet investigated.
REQ-616-NOEFFECT BLOCKED 1440x900: 15 EFFECT, 2 NOOP-CURRENT-PAGE, 3 NOOP-DEFECT (e.g. HOME-HowItWorks), 8 NOT-FOUND (run still partial); 1280x800: 10 EFFECT, 2 NOOP-CURRENT-PAGE, 16 NOT-FOUND (run still active when exported). The 26 controls are therefore not yet classified. Known: dev lacks the ChoosePage pointer-events fix (b98db3544), so ABOUT rows are expected to fail on dev.
Not worked on: ARCHIVE row, screenshots per row, fixes, other REQ rows.
Cleanup NOT done (runs still active, evidence needed): App inspire-c87-walk616f, schema amrali_cat.c87_walk616f_tmp (volume rel), workspace folders inspire-install-c87-walk616f, walks616f.
WAITING 2 noeffect walk runs on my-gcp (folders ne_desktop_20261215T213319Z, ne_laptop_20261215T213404Z under walks616f): re-export, classify, then clean up
