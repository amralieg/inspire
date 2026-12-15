# fix608 (REQ-608: demo bar choices as icon cards)

Cause: `app/frontend/src/components/ShowcaseBar.jsx` rendered the demo switch as a native `<select data-showcase-switch>`; the probe rule hiddenChoices (`app/frontend/test/ui/support/uiFlowProbe.js:30`, any visible select with 2-6 options) reported `select(n): ...` on every demo page.
Fix: the select is now the existing `OptionCards` (radiogroup "Choose a demo", one icon card per demo, arrow keys and click pick). Closing grep: `<select` in ShowcaseBar.jsx and `data-showcase-switch` as an element: none left (only the attribute on the card group). No decided test asserts the select (the only ShowcaseBar assertion is `showcase.build` in `app/backend/test/showcase.test.js:432`, still true).
Test (fail-first): `app/frontend/test/ui/req608ShowcaseCards.ui.test.mjs` with harness case `showcaseBarSwitch`: 0 selects, 5 radios, hiddenChoices [], keyboard and click pick, at 1440x900 and 1280x800. Fails on the old component (2 of 2), passes on the new (2 of 2); req512FullWidth demo bar tests still pass.
Regenerated: frontend `npm run build` (dist), embed write (app_shell.b64 and pins already current; `embed.py check` ok), `bundle-agent-notebook.mjs` leaves no diff, both notebooks cmp equal, 5,896,057 bytes (< 6,000,000), `noCompanyNames` 9/9 pass.
Note: the installed build carries 3 demos (not 5); the walk covered the Review tab of every demo, since the same ShowcaseBar renders on all demo pages.

REQ608_demo1_desktop PASS build b0f6a071e, served asset index-P8T6lQ8e.js = dist build, scratch App inspire-c86-fix608 (my-aws), 1440x900, clicked card "Retail and supply chain", hiddenChoices [], 0 selects, 0 console/4xx/5xx, serverless walk run 652349373551509, shot reports/c86/fix608_shots/REQ608_demo1_desktop.png
REQ608_demo2_desktop PASS same run, card "NYC Taxi Operations", shot REQ608_demo2_desktop.png
REQ608_demo3_desktop PASS same run, card "TPC-DS Retail", shot REQ608_demo3_desktop.png
REQ608_demo1_laptop PASS 1280x800, card "Retail and supply chain", shot REQ608_demo1_laptop.png
REQ608_demo2_laptop PASS 1280x800, card "NYC Taxi Operations", shot REQ608_demo2_laptop.png
REQ608_demo3_laptop PASS 1280x800, card "TPC-DS Retail", shot REQ608_demo3_laptop.png

Walk script: `app/scripts/live_walk/walk608.mjs` (needs `uiFlowProbeSrc.mjs`, a copy of the probe, next to it at submit time; walk_task copies only .mjs).
D-33 cleanup: deleted App inspire-c86-fix608 (state DELETING at report time), workspace folder inspire_install_c86fix608, walk result folders walk608_20261215T195225Z and walk608_20261215T195426Z. No jobs, schemas, Genie spaces, dashboards or alerts were created beyond those. Failed first runs: installer run 39766816704481 (installer lacked its release tag, re-stamped) and walk run 9302313169810 (probe file not copied); both are one-off runs.
DONE 7323845ed
