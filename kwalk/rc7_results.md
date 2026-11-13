# rc.7 results (Data Filters), inspire-kinds-rc7, my-uae

App: https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com/ (installed 14:31, 6/6 verified by coordinator). Own business name: "Walk rc7 Tokyo". Filter: sales_transactions.product = 'Tokyo Tidbits' (583 of 3,333 rows, verified by read-only SQL).

## Steps

| Step | State | Evidence |
|---|---|---|
| 1. Data Filters collapsed by default | 🟢 PASS | Read-only probe at 14:33: labeling checkbox and table controls absent until the section is opened. |
| 1. Untick 1 to 2 columns (cardNumber, paymentMethod) | 🟡 NOT CONFIRMED | Click ran; the checkbox reads unchecked before and after, so I cannot tell it took effect. |
| 1. Row filter product = Tokyo Tidbits | 🟢 PASS | Filter 1 shows product, "is", value committed with Enter. |
| 1. Label filled from the value | 🟢 PASS | Label input reads "Tokyo Tidbits". |
| 2. Schema pick opens to its tables | 🟢 PASS on samples.bakehouse (6 tables). The final run used the `_inspire` copy (see deviation). |
| 3. Discover run id at start | 🟢 | Run 371808322381892, job 274013798029640, session 1794495363431701867. TERMINATED SUCCESS. |
| 3. [DATA-FILTER-LABEL FIRED] | 🟡 UNVERIFIED | Zero matches in the App's step messages. The volume log is not readable from my side. |
| 3. Use cases carrying the label | 🟢 13 of 13 | All 13 carry "Tokyo Tidbits" in `name_with_technique`. The plain `use_case` field has no label. |
| 4. MVP build on a filtered use case | 🔴 FAIL (not started) | N01-U01 "Catch Tokyo Tidbits sales…". The App's implement status: "the MVP run could not start: Table scope names inspire_kinds_rc7._inspire.sales_transactions, which is not picked under Unity Catalog Metadata." No build job created. |
| 4. Row count 583 vs 3,333 | ⚫ NOT RUN | No build run. |
| 5. Build card name shows the label | 🟢 | Build card: "Catch Tokyo Tidbits sales whose total breaks the price rules using controls testing". Review card not checked. |

## Deviations and findings

- The samples.bakehouse copy fails the App's "Copy into" with "Could not copy … already exists", because the copies from rc.5 are still in `inspire_kinds_rc7._inspire`. Copying into a new target fails with "schema does not exist". Creating a schema by SQL was denied earlier, so the walk used the existing `_inspire.sales_transactions` copy instead. This is a copy-path defect (REQ-038 class).
- The MVP build's table-scope check rejects the picked copy, though Discover accepted it. This is the blocker for step 4 and likely a rc.7 defect.
- Step 3 log line is unverified; a volume-log read from an identity with access would settle it.

## Not run

REQ-119 full pass, REQ-021 and REQ-022 row-count comparison (blocked by step 4), REQ-100.
