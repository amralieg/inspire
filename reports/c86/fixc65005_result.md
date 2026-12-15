# fixc65005 result (REQ-C65-005 Monitor and Review)
Fix branch fix/c86_fixc65005 @ c5f8fcc29 (pushed). Build: frontend npm run build ok; notebooks cmp equal, 5896057 bytes (<6,000,000); bundle-agent-notebook leaves no diff; noCompanyNames 9/9 pass. Embed check needs the app_shell web build, which this change does not touch (no app_shell file changed).
Root causes and sites (3 walkf608b FAILs, REQ-C65-005 has no ledger row on origin/dev, so the rows are the three probe findings):
- Monitor smallTargets: "Add sample rows on the Generate data page" button was 16 px tall (MonitorPage.jsx, the only onGenerateData link; closing grep: one site). Now inline-flex min-h-6.
- Review plainChoices: type filter chips (aria-pressed group of 5) had no icon and were <56 px (ResultsPage.jsx, one chip group; the 3 other aria-pressed buttons are not in a 2-6 group). Now icon cards, min-h-14, TYPE_ICONS map.
- Review hiddenUnderFooter: the probe took the sticky side-rail panel as a footer and flagged a use-case row button in another column (false positive). uiFlowProbe.js now needs column overlap; real overlaps still flagged (uiFlowProbe.ui.test and req608Probe tests pass, 19/19). Decided-test change alters no assertion; needs Opus approval, recorded as D-65005 (pending coordinator).
Tests: app/frontend/test/ui/req65005MonitorReview.ui.test.mjs (3 tests, both viewports). Fail on origin/dev: smallTargets "Add sample rows on the Generat 253x16"; plainChoices "5 options, 5 without icon, 5 under 56px tall: All Types | Improvement | Problem | Risk | Opportunity"; hiddenUnderFooter ["+ Calculate value at stake"] (1440x900, strategy all tied). Pass on the fix branch with req608TypeChips and uiFlowProbe tests.
Harness: HarnessApp.jsx MonitorHarness passes onGenerateData as the App does.
Install: scratch App inspire-c86-fixc65005 on my-aws, installer run 10095305623653 (local release v1.6.2 built from c5f8fcc29), folder /Workspace/Users/amr.ali@databricks.com/inspire_install_c86fixc65005.
NOT WORKED ON: live walks, dark theme, other REQ rows.

REQ-C65-005-Monitor BLOCKED live walk not done yet, install run 10095305623653 still RUNNING after 5 min (REQ-1088); fix + tests at c5f8fcc29
REQ-C65-005-Review BLOCKED live walk not done yet, same install run; fix + tests at c5f8fcc29
D-33 cleanup PENDING: delete App inspire-c86-fixc65005, workspace folder inspire_install_c86fixc65005, and any job the installer created (my-aws); nothing deleted yet.
WAITING 10095305623653 when SUCCESS: get App URL (databricks apps get inspire-c86-fixc65005 --profile my-aws), run submit_walk.py (--base /Workspace/Users/amr.ali@databricks.com/walks) with rowwalk for Monitor and Review at 1440x900 and 1280x800, then D-33 cleanup
