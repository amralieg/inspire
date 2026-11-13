# rc.8 results (Data Filters), inspire-kinds-rc7, my-uae

Business name "Walk rc8 Tokyo". Filter: sales_transactions.product = 'Tokyo Tidbits'.

| Step | State | Evidence |
|---|---|---|
| 1. Data Filters collapsed by default | 🟢 PASS | Labeling checkbox and table controls hidden until the section opens. |
| 1. Tree catalog > schema > table | 🟢 PASS | inspire_kinds_rc7 (24 schemas) > _inspire (15 tables) > sales_transactions. |
| 1. Column grid, all ticked at start | 🟢 PASS | 10 of 10 columns ticked. |
| 1. Untick cardNumber, tick flips | 🟢 PASS | Checkbox false; summary "9 of 10 columns ticked". |
| 1. Unselect all, then Select all | 🟢 PASS | "0 of 10 columns" then "10 of 10 columns ticked". |
| 1. Row filter product = Tokyo Tidbits shows as chip | 🟢 PASS | Chip "rows where product is Tokyo Tidbits". Row count not shown on the chip. |
| 1. Add row filter greyed on unticked column | 🟢 PASS | cardNumber's Add row filter disabled = true. |
| 2. Tick label box, fills "Tokyo Tidbits" | 🟢 PASS | Label input reads "Tokyo Tidbits". |
| 3. Strategy PDF ticked by default | 🟡 WORDING | Default ticked is "PDF Catalog" (pressed = true). Label is not "Strategy PDF". |
| 4. Discover run | 🟢 PASS (run) | Run 411129861441445, job 882096818060858, session 1794501200534488706. TERMINATED SUCCESS. |
| 4. Data Filter Label step, "[DATA-FILTER-LABEL FIRED] n of n" | 🔴 FAIL | No step named "Data Filter Label"; zero step messages contain the line. |
| 4. Use case names carry "Tokyo Tidbits" | 🟢 PASS | 12 of 12 in use_case and name_with_technique. |
| 5. MVP build on a labelled use case | 🔴 CANCELLED | Run 52337720064329 (N01-U01). Cancelled by the coordinator to install rc.9. 246 rows filled at stop; no final count. |
| 5. Row count against 583 | ⚫ NOT RUN | No final count. |

## Notes

- The MVP run was cancelled by the coordinator to install rc.9, so the MVP check is not complete on rc.8.
- The run's owning service principal shows as canceller; this is the App's SP, not a user action.
- Redo the MVP check on rc.9 once installed: one filtered Discover, then one MVP build, reporting its final row count against 583.
