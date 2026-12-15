# walkdocs2y (predecessor walkdocs2x run 464725585910396, my-adp, desktop/light only)
Predecessor never pushed a branch or result file, so its row list and "second Discover run" plan were not available; rows below are those the run itself reported. Seeded from origin/dev.
J01_home PASS home page loaded, no console errors, no 4xx/5xx (shots/J01_home_desktop_light.png)
J02_getstarted PASS get-started page loaded, clean (shots/J02_getstarted_desktop_light.png)
W01_start PASS wizard start clicked through, clean
W02_path PASS path step, clean
W03_data PASS data step, clean
W04_classify PASS classify step, clean
W05_links FAIL locator.click timeout 20000ms in the table picker dialog (checkboxes/Include selected visible, "Include selected" and "Next" disabled; samples.bakehouse not selectable); same failure in both task attempts (23:53 and 00:05), so deterministic
W06_filters BLOCKED after W05_links
W07_domains BLOCKED after W05_links
W08_review BLOCKED after W05_links
W09_launch BLOCKED after W05_links
laptop (1280x800) viewport: not run, journey.mjs ran desktop only.
Run 464725585910396 ended INTERNAL_ERROR/FAILED; JOURNEY_SESSION=null, so no Discover session exists and the second run was NOT submitted (nothing to follow, plan unknown). Results folder: /Workspace/Users/<owner>/walks/walkdocs2x_s01a_20261214T234137Z. Not worked on: fixing W05 product/test code, laptop viewport.
BLOCKED W05_links click timeout is deterministic; needs a fix to the table-picker selector or app before a second Discover run
