# rc.10 (v1.5.2-rc.10) customer rehearsal: fresh install walk

Walker 2. Profile my-uae. App: inspire-cust-rehearsal (NEW). Catalog: inspire_01 (fresh, owner Amr).
Status: 🟡 PREPARED, waiting for the release agent's "installed" message with the App URL.

## Status

| Item | State | Evidence |
|---|---|---|
| Release notes read | 🟢 | `release_notes_rc10.md` |
| kwalk tooling read (lib.mjs, walk.mjs, plan.mjs) | 🟢 | `kwalk/lib.mjs` exports `openSession`, `findClickTarget`, `saveResults`; `walk.mjs` is row-based |
| Release page published | 🟡 | Not yet confirmed. Release notes say "Source: dev at the rc.10 SHA (filled in at publish)" and the SHA is blank |
| App installed (inspire-cust-rehearsal) | 🟡 | Waiting for message from release agent |

## Checklist

| # | Step | State | Evidence |
|---|---|---|---|
| 1 | Installer output: 3 settings (warehouse, Inspire catalog, data catalogs multi-select, all by default), consent line, grants ✅, any "Permission Required" block, summary, App URL | ⚫ | Verbatim from release agent |
| 2 | App opens with no setup wizard (`GET <url>/api/defaults` returns `envSkipsSetupWizard: true`) | ⚫ | |
| 3 | Launch: tables in a different catalog from inspire_01 (inspire_kinds_rc7._inspire.sales_transactions or adb_fe_uae_01). PDF and Excel both ticked by default. Data Filters tree > schema > table; grid; Row Groups > Load groups on product; pick Tokyo Tidbits; label box fills "Tokyo Tidbits" | ⚫ | |
| 4 | Run Discover. PASS = finishes with no permission prompt, no grant step. Use case names carry "Tokyo Tidbits". PDF and Excel both written | ⚫ | |
| 5 | Rename one use case with the pencil (inline, Enter saves). New name on card, Build page, wizard header | ⚫ | |
| 6 | Build MVP for renamed filtered use case. PASS = App PUBLISHES (rc.9 failed with "page question is longer than 240 characters"). App title = new name. Only Tokyo Tidbits rows (583 of 3,333 for sales_transactions). Ask Genie answers 2 questions as tables. App opens from Build page links | ⚫ | |
| 7 | Any permission error anywhere, verbatim, with location | ⚫ | |

## Checks I will run beyond the steps (to avoid a check-bias pass)

| Check | Why |
|---|---|
| Step 6: count the rows in the published App data and compare to 583 (not only the App status) | "Publishes" alone does not prove the filter applied |
| Step 6: list any KPI or chart that was left out, and whether the App shows its note | Release notes say over-long KPIs are "left out with a note". A silent drop is a customer-facing miss |
| Step 4: check the Discover step list for "[DATA-FILTER-LABEL FIRED] n of n" and count names that carry the label | rc.9 showed the step saying 0 of 17 while the final names carried the label. Step text and final names must agree |
| Step 3: confirm the App's service principal has read on the chosen data catalog before Discover | The grant is the install-time proof for step 4 |

## Known risk notes (from rc.9 results)

- rc.9 Discover: the label step printed "0 of 17 names carried the label" while the backup run's final names all carried it. The step counter is unreliable. Verify from the names, not the step text.
- rc.9 build: the MVP failed on the 240-character page question. rc.10 claims to fix this by leaving over-long KPIs out with a note. Confirm the App publishes and that the note is visible.

## Log

| Time (UTC) | Event |
|---|---|
| (pending) | Waiting for install message |

## Step 1 addenda (coordinator correction, 2026-11-13)

| Item | RAG | Evidence |
|---|---|---|
| Build name | 🟢 | Release A renamed v1.5.2-rc.10 → v1.5.3-rc.0 (single-digit rule). Same contents. Installed build is v1.5.3-rc.0. |
| Consent line | 🟢 | Installer output line 65: "Inspire's App will get read access (USE CATALOG, USE SCHEMA, SELECT, BROWSE) on: adb_fe_uae_01, afc_suite_demo, ahmed, ... and 23 more". Preceded by the catalog list. |
| Data-catalog multi-select | 🟡 | Not in the installer output file. Coordinator states it is a notebook widget and the rehearsal used its default, "All catalogs you can use". Not verified from this file. |

Step 3 (browser launch, Data Filters, Tokyo Tidbits on inspire_kinds_rc7._inspire.sales_transactions): ⚫ not started in this turn. Walker run was ended by SubagentHandback before step 3. Resumable via SendMessage.

## Steps 3 to 5 (rc.0 build v1.5.3-rc.0, App inspire-cust-rehearsal, business "Customer Rehearsal")

| # | Step | RAG | Evidence |
|---|---|---|---|
| 3 | Launch: source, Advanced Settings, Data Filters, Row Groups, label | 🟢 | Source inspire_kinds_rc7._inspire.sales_transactions ("1 table" chip). PDF and Excel ticked by default. Grid 10 of 10 columns. Load groups on product: Tokyo Tidbits 583. Tokyo Tidbits ticked. Label box ticked and reads "Tokyo Tidbits". Screenshot: runs/rc10c_rehearsal/shots/wiz19_wiz19_label.png. Caveat: schema and catalog chips stayed on (rc.0 finding, REQ-140). |
| 4 | Discover (run 528265793917922) | 🟢 result / 🔴 grant | TERMINATED SUCCESS, 00:35 to 00:53 UTC. 14 use cases; 14 of 14 "Use Case" names carry "Tokyo Tidbits" (CSV). Output: docs/ holds PDF "Customer Rehearsal-dbx_inspire_en.pdf", Excel "Customer Rehearsal-dbx_inspire.xlsx", CSV, JSON, readme.md, generation_log.txt. Grant line verbatim: "GRANT READ METADATA ON TABLE `inspire_kinds_rc7`.`_inspire`.`sales_transactions` TO `fd5bc9c6-5c93-4266-9dc4-71c1eb3b12d7`" (known rc.0 finding, REQ-138). |
| 4a | Use-case count label | 🟡 | Review and CSV say 14. CSV Best-of-Best reason says "the catalog holds 5 use cases". Home says "5 high quality" (REQ-146). |
| 5 | Rename one use case (pencil, inline) | 🟢 | "Protect Tokyo Tidbits Card Payments to Prevent Fraud Losses" renamed to "Protect Tokyo Tidbits Card Payments from Fraud Losses". Saved; persisted after a fresh-browser reload (card heading shows the new name). Screenshot: runs/rc10c_rehearsal/shots/rev5_rev5_saved.png. Defect: the card heading also repeats the old name joined onto the new one ("…Fraud LossesProtect Tokyo Tidbits Card Payments to Prevent Fraud Losses using anomaly detection") (REQ-144). |

## Step 6 (MVP for N01-U02, job 40478529397665, App inspire-customer-fraud, 02:17 UTC)

| Check | RAG | Evidence |
|---|---|---|
| Job finished | 🟢 | TERMINATED SUCCESS at 02:17 UTC. |
| App published as ready | 🔴 | Build page: "0 of 1 MVP ready. 1 not published, because a vibe was not met." Use case card: "MVP BUILT, RESULTS NOT TRUSTED YET". Genie Agent: "Failed", "Invalid export proto: data_sources.tables must be sorted by identifier" after 3 Genie rounds. Notebook vibe: "Genie found 336 reference rows, fewer than the 1,000 the first method needs". App tile: Running, Open. |
| App title carries the new name | 🔴 | App title: "Card payment fraud monitor · Customer Rehearsal - Databricks Inspire Use Cases Hub". The renamed use case "Protect Tokyo Tidbits Card Payments from Fraud Losses" does not appear in the title. |
| Data shows only Tokyo Tidbits (583 of 3,333) | 🔴 | App page: "The filters could not load, so the page shows all its data: This App is waiting for access to its data. Your data owner needs to grant the App access; the exact grant is under Details." "Cards needing review: Could not load". "Tokyo Tidbits" appears 0 times and "583" 0 times. |
| Root cause of the access error | 🔴 | MVP App service principal 712d7c96-6ab6-4b0c-ac4e-575f9ba253d8 (app-p50o0f) has no grant on inspire_kinds_rc7._inspire.sales_transactions. SHOW GRANTS lists SELECT on the schema and READ METADATA/SELECT for fd5bc9c6 (the Inspire App SP) only. The install grant went to the Inspire App SP, not the MVP App SP. |
| Ask Genie answers 2 questions as tables | ⚫ | Not run. The App cannot read its data, so answers would fail. |
| Permission error verbatim (step 7) | 🔴 | "This App is waiting for access to its data. Your data owner needs to grant the App access; the exact grant is under Details." Location: MVP App, data page. |
| Lakebase fallback (step 7) | 🔴 | Build panel 02:11:55 UTC: "Inspire could not set up Lakebase: permission denied for database databricks_postgres." |
