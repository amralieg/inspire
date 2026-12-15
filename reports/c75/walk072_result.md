# walk072 REQ-072 mode walk (my-gcp, scratch MVP App c75-gen-dbg, forecast layout)
Target: App c75-gen-dbg on my-gcp, a scratch debug copy of a generated MVP App (not an installer build of dev c7841cd1b). No job of the App's service principal was running (checked before the walk). Served assets/app.js sha256 ae27e039c79a equals the workspace source copy. Run 909170161509904 (serverless, walk SP). Screenshots: reports/c75/walk072_shots/.
Mode list from the App shell: Work modes queue, plan, forecast (Review/Accuracy), scenarios, explore, ask (Performance views: Performance, Accuracy, Usage, Answer quality). A generated App carries one mode per page layout; this App has one page (forecast), so only Review and Accuracy are reachable. No existing REQ-072 walk found in reports or ledger.
REQ-072_Review_1440x900 PASS run 909170161509904, App https://c75-gen-dbg-8259555029405006.gcp.databricksapps.com/#/ai007uc004/work, loaded route, mission text present, 0 console errors, 0 4xx/5xx, hash match, shot REQ-072_Review_desktop.png
REQ-072_Review_1280x800 PASS run 909170161509904, same route, 0 console errors, 0 4xx/5xx, shot REQ-072_Review_laptop.png
REQ-072_Accuracy_1440x900 FAIL run 909170161509904, #/ai007uc004/performance: tiles render (Forecast error 23%, Bias, Error vs naive, Override lift) but the page text never shows the word "Accuracy" (no title or tab), my check expects the mode label; 0 console errors, 0 4xx/5xx, shot REQ-072_Accuracy_desktop.png
REQ-072_Accuracy_1280x800 FAIL run 909170161509904, same cause, shot REQ-072_Accuracy_laptop.png
REQ-072_Explore BLOCKED no published MVP App with the explore layout on my-gcp (apps list: only c75-gen-dbg is a generated App); not installed per brief
REQ-072_Ask BLOCKED same: no ask-layout App
REQ-072_Scenarios BLOCKED same: no scenario-layout App
REQ-072_Plan BLOCKED same: no plan-layout App
REQ-072_Queue-Work BLOCKED same
REQ-072_Re-solve BLOCKED needs a plan-layout App
REQ-072_edit-form,Alerts,Impact,Feedback,paging,20+columns,RTL,Settings BLOCKED not in this brief's mode list; not walked

Issues (not fixed, non-goal):
- ISSUE Low: Accuracy view shows no title or active tab label "Accuracy" and tiles sit flush against the left edge (see shot REQ-072_Accuracy_desktop.png).
- ISSUE Medium: no walkable App exists for 5 of 6 layouts on my-gcp; REQ-072 cannot reach DONE until an installed build publishes one MVP App per layout.
BLOCKED needs MVP Apps for explore, ask, scenarios, plan layouts (Review and Accuracy walked, Accuracy FAIL)
