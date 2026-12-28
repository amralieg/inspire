# walk616h result
Runs (my-gcp) both SUCCESS: desktop 1082821137743326, laptop 685034606182516. Rerun of the 4 ABOUT rows after a selector change: desktop 811148359080231, laptop 307323008486983. Branch scratch/c78_walk616h. Raw results.json in reports/c75/walk616h/.

## Totals per viewport (rows excluding the assets line)
desktop: 16 EFFECT, 7 NOOP-CURRENT-PAGE, 4 NOT-FOUND, 1 NOOP-DEFECT. laptop: 17 EFFECT, 6 NOOP-CURRENT-PAGE, 4 NOT-FOUND, 1 NOOP-DEFECT. No console error, page error, bad response or failed request in any row that ran.

## RUN-ReadAgain 403
Cleared. RUN-05Run, RUN-Theme and RUN-ReadAgain issued GET /api/inspire/implement/money and /api/run/pages with empty badResponses on both viewports (desktop_RUN-ReadAgain, laptop_RUN-ReadAgain: EFFECT).

## Remaining non-PASS rows
- VALUE-Heading NOOP-DEFECT (both viewports): walk artefact, the path click already opens the panel and the second click on the same button changes nothing. Product observation (Very Low, from walk616f): the "Value across all runs" button stays visible after opening and has no aria-expanded.
- ABOUT-01Start/Theme/Heading/Change NOT-FOUND (both viewports, 8 rows): first run, click on "About this value" timed out. Cause hypothesis was the first match sitting in a clipped strip; I added reachableX (walk616_lib.mjs) and a test (walkSelectors 9 pass, noCompanyNames 9 pass). Rerun still fails, now with a different message: Playwright says another element intercepts pointer events, a button with class "before:absolute before:inset-0", which is the stretched run-row button in ChoosePage.jsx:557. So the info icon of the run row's value tile is covered by the row's click overlay at the point Playwright clicks. The full message was cut at 160 chars, so the exact point is unproven.
- NEW ISSUE, Low, UNPROVEN: control "About this value" (ValueInfo.jsx) in the run-row value tile on the Start page (ChoosePage.jsx) may not receive a click, the row overlay takes it. Hover and keyboard focus still show the text. To prove: rerun with the full error and elementFromPoint at the icon centre. Not a walk artefact as far as shown, not confirmed as a product defect either.

## Per row per viewport
- PASS desktop HOME-Agent: click Agent; EFFECT; shot desktop_HOME-Agent.png
- PASS desktop HOME-WhatYouGet: click What you get; EFFECT; shot desktop_HOME-WhatYouGet.png
- PASS desktop HOME-HowItWorks: click How it works; EFFECT; shot desktop_HOME-HowItWorks.png
- PASS desktop HOME-GetStarted-01Start: click Get Started > 01 Start; EFFECT; shot desktop_HOME-GetStarted-01Start.png
- PASS desktop HOME-GetStarted-Theme: click Get Started > /^Switch to (light|dark) mode$/i; EFFECT; shot desktop_HOME-GetStarted-Theme.png
- PASS desktop START-01Start: click 01 Start; NOOP-CURRENT-PAGE (control is the current page marker); shot desktop_START-01Start.png
- PASS desktop START-Theme: click /^Switch to (light|dark) mode$/i; EFFECT; shot desktop_START-Theme.png
- PASS desktop START-Change: click Change; EFFECT; shot desktop_START-Change.png
- PASS desktop START-Recent: click Recent; EFFECT; shot desktop_START-Recent.png
- PASS desktop REVIEW-03Review: click 03 Review > 03 Review; NOOP-CURRENT-PAGE (control is the current page marker); shot desktop_REVIEW-03Review.png
- PASS desktop REVIEW-Theme: click 03 Review > /^Switch to (light|dark) mode$/i; EFFECT; shot desktop_REVIEW-Theme.png
- PASS desktop RUN-05Run: click 05 Run > 05 Run; NOOP-CURRENT-PAGE (control is the current page marker); shot desktop_RUN-05Run.png
- PASS desktop RUN-Theme: click 05 Run > /^Switch to (light|dark) mode$/i; EFFECT; shot desktop_RUN-Theme.png
- PASS desktop RUN-ReadAgain: click 05 Run > Read the deployed use cases again; EFFECT; shot desktop_RUN-ReadAgain.png
- PASS desktop VIEWALL-03Review: click View all runs > 03 Review; NOOP-CURRENT-PAGE (control is the current page marker); shot desktop_VIEWALL-03Review.png
- PASS desktop VIEWALL-Theme: click View all runs > /^Switch to (light|dark) mode$/i; EFFECT; shot desktop_VIEWALL-Theme.png
- PASS desktop VALUE-01Start: click Value across all runs > 01 Start; NOOP-CURRENT-PAGE (control is the current page marker); shot desktop_VALUE-01Start.png
- PASS desktop VALUE-Theme: click Value across all runs > /^Switch to (light|dark) mode$/i; EFFECT; shot desktop_VALUE-Theme.png
- FAIL desktop VALUE-Heading: click Value across all runs > Value across all runs; NOOP-DEFECT (second click on an already-open panel); shot desktop_VALUE-Heading.png
- PASS desktop VALUE-Change: click Value across all runs > Change; EFFECT; shot desktop_VALUE-Change.png
- PASS desktop WIZ-NoProfile: click Start New Discovery > No profile; NOOP-CURRENT-PAGE (control is the current page marker); shot desktop_WIZ-NoProfile.png
- FAIL desktop ABOUT-01Start: click About this value > 01 Start; NOT-FOUND (click timeout, see below); shot desktop_ABOUT-01Start.png
- FAIL desktop ABOUT-Theme: click About this value > /^Switch to (light|dark) mode$/i; NOT-FOUND (click timeout, see below); shot desktop_ABOUT-Theme.png
- FAIL desktop ABOUT-Heading: click About this value > About this value; NOT-FOUND (click timeout, see below); shot desktop_ABOUT-Heading.png
- FAIL desktop ABOUT-Change: click About this value > Change; NOT-FOUND (click timeout, see below); shot desktop_ABOUT-Change.png
- PASS desktop CHANGE-01Start: click Change > 01 Start; NOOP-CURRENT-PAGE (control is the current page marker); shot desktop_CHANGE-01Start.png
- PASS desktop CHANGE-Theme: click Change > /^Switch to (light|dark) mode$/i; EFFECT; shot desktop_CHANGE-Theme.png
- PASS desktop CHANGE-Change: click Change > Change; EFFECT; shot desktop_CHANGE-Change.png
- PASS laptop HOME-Agent: click Agent; EFFECT; shot laptop_HOME-Agent.png
- PASS laptop HOME-WhatYouGet: click What you get; EFFECT; shot laptop_HOME-WhatYouGet.png
- PASS laptop HOME-HowItWorks: click How it works; EFFECT; shot laptop_HOME-HowItWorks.png
- PASS laptop HOME-GetStarted-01Start: click Get Started > 01 Start; EFFECT; shot laptop_HOME-GetStarted-01Start.png
- PASS laptop HOME-GetStarted-Theme: click Get Started > /^Switch to (light|dark) mode$/i; EFFECT; shot laptop_HOME-GetStarted-Theme.png
- PASS laptop START-01Start: click 01 Start; NOOP-CURRENT-PAGE (control is the current page marker); shot laptop_START-01Start.png
- PASS laptop START-Theme: click /^Switch to (light|dark) mode$/i; EFFECT; shot laptop_START-Theme.png
- PASS laptop START-Change: click Change; EFFECT; shot laptop_START-Change.png
- PASS laptop START-Recent: click Recent; EFFECT; shot laptop_START-Recent.png
- PASS laptop REVIEW-03Review: click 03 Review > 03 Review; NOOP-CURRENT-PAGE (control is the current page marker); shot laptop_REVIEW-03Review.png
- PASS laptop REVIEW-Theme: click 03 Review > /^Switch to (light|dark) mode$/i; EFFECT; shot laptop_REVIEW-Theme.png
- PASS laptop RUN-05Run: click 05 Run > 05 Run; EFFECT; shot laptop_RUN-05Run.png
- PASS laptop RUN-Theme: click 05 Run > /^Switch to (light|dark) mode$/i; EFFECT; shot laptop_RUN-Theme.png
- PASS laptop RUN-ReadAgain: click 05 Run > Read the deployed use cases again; EFFECT; shot laptop_RUN-ReadAgain.png
- PASS laptop VIEWALL-03Review: click View all runs > 03 Review; NOOP-CURRENT-PAGE (control is the current page marker); shot laptop_VIEWALL-03Review.png
- PASS laptop VIEWALL-Theme: click View all runs > /^Switch to (light|dark) mode$/i; EFFECT; shot laptop_VIEWALL-Theme.png
- PASS laptop VALUE-01Start: click Value across all runs > 01 Start; NOOP-CURRENT-PAGE (control is the current page marker); shot laptop_VALUE-01Start.png
- PASS laptop VALUE-Theme: click Value across all runs > /^Switch to (light|dark) mode$/i; EFFECT; shot laptop_VALUE-Theme.png
- FAIL laptop VALUE-Heading: click Value across all runs > Value across all runs; NOOP-DEFECT (second click on an already-open panel); shot laptop_VALUE-Heading.png
- PASS laptop VALUE-Change: click Value across all runs > Change; EFFECT; shot laptop_VALUE-Change.png
- PASS laptop WIZ-NoProfile: click Start New Discovery > No profile; NOOP-CURRENT-PAGE (control is the current page marker); shot laptop_WIZ-NoProfile.png
- FAIL laptop ABOUT-01Start: click About this value > 01 Start; NOT-FOUND (click timeout, see below); shot laptop_ABOUT-01Start.png
- FAIL laptop ABOUT-Theme: click About this value > /^Switch to (light|dark) mode$/i; NOT-FOUND (click timeout, see below); shot laptop_ABOUT-Theme.png
- FAIL laptop ABOUT-Heading: click About this value > About this value; NOT-FOUND (click timeout, see below); shot laptop_ABOUT-Heading.png
- FAIL laptop ABOUT-Change: click About this value > Change; NOT-FOUND (click timeout, see below); shot laptop_ABOUT-Change.png
- PASS laptop CHANGE-01Start: click Change > 01 Start; NOOP-CURRENT-PAGE (control is the current page marker); shot laptop_CHANGE-01Start.png
- PASS laptop CHANGE-Theme: click Change > /^Switch to (light|dark) mode$/i; EFFECT; shot laptop_CHANGE-Theme.png
- PASS laptop CHANGE-Change: click Change > Change; EFFECT; shot laptop_CHANGE-Change.png

NOT DONE: ABOUT rows have no PASS; the one allowed resubmit is used. Selector fix extends app/backend/test/walk616Selectors.test.js (+8 lines), walk scripts +3/-3 (src), no deletions elsewhere.
BLOCKED ABOUT rows still fail after the one allowed resubmit: the run-row overlay button intercepts the click on the About this value icon; needs the full error text and elementFromPoint to prove a product defect
