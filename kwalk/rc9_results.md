# rc.9 results (Data Filters, groups), inspire-kinds-rc7, my-uae

Business name "Walk rc9 Groups". Installed 18:36 GMT, verified 6/6 by coordinator.

## REQ-125 (groups and layout)

| Check | State | Evidence |
|---|---|---|
| No "Open to list" text | 🟢 PASS | Page text probe: "Open to list" absent. |
| Tree and grid side by side | 🟢 PASS | Screenshot `out/rc9_df_open.png`: tree left, column grid right, both visible. |
| Dragging the divider resizes them | ⚫ NOT CHECKED | Not tested in this walk. |
| Load groups on product shows values with counts | 🟢 PASS | Screenshot `out/rc9_product_groups.png`: 6 values with counts (Golden Gate Ginger 586, Tokyo Tidbits 583, Outback Oatmeal 561, Pearly Pies 550, Austin Almond Biscotti 530, Orchard Oasis 523). |
| Tick Tokyo Tidbits, chip appears | 🟢 PASS | Chip "10 columns, rows where product is one of Tokyo Tidbits". |
| Done collapses the list | 🟢 PASS | List-open check after Done: false. |
| Numeric column shows the Row filters hint | 🟢 PASS | cardNumber LONG shows "Use Row filters for numbers and dates." |
| Load groups on paymentMethod shows only values inside Tokyo rows | 🟢 PASS (partial) | Groups shown: amex 34, mastercard 25, visa 18 (3 values, 77 total, under the current filters including quantity = 1). Those are values inside the Tokyo rows; the 77 total reflects the extra quantity filter. |

## REQ (label)

| Check | State | Evidence |
|---|---|---|
| Tick label box, text reads "Tokyo Tidbits" | 🟢 PASS | Label input = "Tokyo Tidbits". Screenshot `out/rc9_label_ticked.png`. |
| Adding a row filter leaves the label unchanged | 🟢 PASS (with deviation) | Added quantity filter; label stayed "Tokyo Tidbits". Operator used was "is" (value 1), not "is at least": the "is at least" button was not found in the popover. |

## Discover (item 3)

| Check | State | Evidence |
|---|---|---|
| Discover run | 🟡 RUNNING | Run 1101024358434165, job 98539125389967, session 1794509345530611897. Submitted with product = Tokyo Tidbits, label ticked, no numeric filter. |
| Steps list "Inspire is working on data filter label" with "[DATA-FILTER-LABEL FIRED] n of n" | 🔴 FAIL | Verbatim (19:03:58 UTC): "[DATA-FILTER-LABEL FIRED] 0 of 17 names carried the label "Tokyo Tidbits"; re-asked 17, deterministic rewrite 0, kept 0 user-named". |
| Every name carries "Tokyo Tidbits" | 🔴 FAIL (per the step) | The step reports 0 of 17. Use-case list not readable yet (run still writing); confirm after the run ends. |
| PDF written | ⚫ PENDING | PDF Catalog is pressed by default; not yet checked. |

## MVP build (item 4)

⚫ NOT STARTED. Waits for Discover to finish. Do not cancel; report every 15 min.


## Build #1 (Tokyo Tidbits, run 1007858151476487)

| Item | State | Evidence |
|---|---|---|
| MVP run | 🟡 TERMINATED SUCCESS, App not published | Pipeline completed ended_success 19:58:12 UTC. |
| App | 🔴 NOT PUBLISHED | Implement status, verbatim: "App not published: the App still failed after 3 Genie rounds: page.json does not fit the App: the page question is longer than 240 characters". |
| Genie room id | 01f1ded29b461be4a639db0041187dfa | From implement status genie_space_url. |
| Result rows | 15 | implement status result_rows = 15. Not 583, not 3,333. |
| Restart | not done | Coordinator: do not restart. REQ-133 (over-long generated text shortened instead of blocking publish) ships in rc.10. |

## Backup Discover (Walk rc9 Backup, run 733581476914450, session 1794511199917839338)

| Item | State | Evidence |
|---|---|---|
| Discover | 🟢 TERMINATED SUCCESS | 13 use cases. |
| Label step | 🔴 FAIL (step text) | Verbatim: "[DATA-FILTER-LABEL FIRED] 0 of 13 names carried the label "amex and visa"; re-asked 13, deterministic rewrite 0, kept 0 user-named". |
| Final names | 🟢 13 of 13 | All 13 carry "amex and visa" in use_case and name_with_technique. Step count and final names disagree. |

## Backup MVP (run 1117183078967002, N01-U01 "Detect amex and visa Transaction Anomalies to Prevent Payment Fraud")

⚫ RUNNING. Watching for the "longer than N characters" refusal; will report verbatim with the field name.
