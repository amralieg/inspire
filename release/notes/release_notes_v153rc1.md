# Inspire v1.5.3-rc.1 (release candidate)

Pre-release for testing, not latest. Built from dev at the rc.1 commit (SHA filled in at publish). Keep the latest release for production until this candidate is promoted.

## Summary

v1.5.3-rc.1 is the first 1.5.3 build meant for a customer installation. It keeps the rc.0 installer and catalog changes and fixes what the rc.0 walkthroughs showed on fresh installs and built apps. Metric views that point at missing tables are hidden. Permission refusals open one dialog with the exact GRANT statements instead of inline text. The Build wizard is shorter and easier to follow. Built MVP apps can read their own data, publish when a run finds no exceptions, and answer questions without a Genie space.

## Highlights

- **Metric views are hidden.** They no longer appear in Data Filters, the table picker or Discover scans (REQ-128).
- **One Permission Required dialog.** Every refusal lists the exact GRANT statements with a Copy button. Successful checks show nothing (REQ-131, REQ-137, REQ-138, REQ-149, REQ-150).
- **Nine-step Build wizard.** One folding section open at a time, with Next opening the next (REQ-142).
- **Build progress as an overlay.** The progress drawer covers the page instead of squeezing it (REQ-143).
- **Honest zero state.** A run with no exceptions publishes an App that says so, with the as-of cut-off in words (REQ-147).
- **Ask without a Genie space.** The App's own agent answers when a use case has no Genie Agent space (REQ-152).

## Detailed changes

### Data Filters and table picking

| REQ | What changed | Why | Impact |
|---|---|---|---|
| REQ-128 | Metric views are not tables. They are left out of the App listing, the tree counts, Discover's schema scan and explicit picks. A saved metric-view pick is dropped on load with a note. | A metric view can point at a source table that no longer exists, and the picker offered it anyway. | Metric views never appear in Data Filters, the Launch picker or Discover. |
| REQ-129 | The Data Filter label is carried at generation. The FIRED log line reports the count at generation and the count after repair. | The first pass dropped the label, and the log read as if none had it. | The label appears in the first pass. The log shows both counts. |
| REQ-140 | A picked table is the whole scope. Picking one table no longer leaves its schema and catalog selected. | Removing the leftover chips cleared the table, so Discover could scan a whole schema. | A table pick sends only that table. |

### Permissions

| REQ | What changed | Why | Impact |
|---|---|---|---|
| REQ-131 | Service principal grants stay for jobs. Every interactive App read (browse, Load groups, counts, previews, grouping profile) uses the person's token. Each needed grant opens one shared dialog. | Interactive reads should show what the person can see, and a missing grant should be easy to hand to an administrator. | One dialog for every grant, with the exact statements and Copy. |
| REQ-137 | Every permission refusal in the App, Data Filters included, opens the dialog with Copy and Try again. | Refusals appeared as inline text with no next step. | One place to act on a refusal. |
| REQ-138 | The access probe honors inherited catalog and schema grants. The App shows no banner when access is fine or was granted automatically; those cases go to the run log only. A refusal shows one short line and See the grants. | Raw GRANT statements in a banner frightened people off, and inherited access was granted again. | Quiet when access works. One dialog when a person must act. |
| REQ-149 | Every Lakebase permission refusal opens the dialog with its exact GRANT. A schema that already exists needs no CREATE on the database. | A Lakebase refusal stopped the build with a generic message. | The person gets the statement to run. |
| REQ-150 | The build grants the MVP App's principal USE CATALOG, USE SCHEMA and SELECT on each of its scope views. A refused scope-view grant opens the dialog. Details lists each unreadable object once. | A built App could not read its own scope views, so its pages said they were waiting for access. | A built App reads its scope views. A refusal is shown once. |

### Build wizard

| REQ | What changed | Why | Impact |
|---|---|---|---|
| REQ-139 | A fresh install shows a normal first-run state, with no internal table names. | The home page showed a session-table error before the first run. | A clean first screen. |
| REQ-141 | Money at stake: choices on the left with inline radios, the calculation and a worked example on the right, folding sections, a default rule, an ISO currency picker, and a periods dropdown that also accepts typed values. | The old step left empty space, gave no guidance, and needed each value typed by hand. | Each use case gets a default value the person can change. |
| REQ-142 | Nine steps. Who uses the App and page storage are one step. Run it is removed, and its schedule moves to First run (default Run once now). One section folds open at a time, and Next opens the next. | The wizard nested steps inside steps and had too many of them. | A shorter path with one section open at a time. |
| REQ-143 | The Build progress drawer overlays the Build page. It stays closed on load and opens when a build starts or Show progress is pressed. | The panel pushed the page to one side. | The page keeps its width. |
| REQ-144 | Opening the use case rename selects the whole current name, so typing replaces it. | The box opened with the cursor at the start, so the new name was typed in front of the old one. | A rename stores only the new name. |
| REQ-145 | Use case card header buttons keep equal widths and wrap. | Buttons overlapped and the title was cut. | Readable cards. |
| REQ-146 | The Best-of-Best label counts the quality-bar subset. | The label reported 5 use cases while 14 were held. | Counts match the catalog. |

### MVP apps and Genie

| REQ | What changed | Why | Impact |
|---|---|---|---|
| REQ-147 | A zero-exception run writes an empty result table and passes the written-key check. A page whose charts are all flat with no exception shows one plain panel. The stored run summary states the as-of cut-off and data age in words. | A run with no exceptions was rejected as failed, and the App was not published. | The App publishes with an honest zero state. |
| REQ-148 | The Genie Agent's table list is sorted before every send, through one sorter. | The Genie API rejected an unsorted table list after a Data Filter rename. | The Genie Agent builds. |
| REQ-152 | The App's Ask panel stays on when a page has no Genie space and the App runs in agent mode. The Genie space is one tool of the agent. | The whole panel turned off, although the agent does not need a Genie space. | Ask works on every page. |

## Known risks and regressions

| Risk | Severity | Mitigation |
|---|---|---|
| REQ-142, REQ-147 and REQ-150 are proven in browser and backend tests on the candidate head. Their live walks on a fresh install are not yet run. | High until the walk passes | Install checks and one live MVP build run before the candidate goes to a customer. |
| REQ-148 (Genie sort) and REQ-150 (scope-view grant) are not yet proven on a live run. | High until the walk passes | Same live walk. |
| The Build wizard has nine steps. A draft saved in rc.0 may open on a different step. | Low | Draft values are kept. Only the step order differs. |
| Metric views are no longer offered anywhere in the App. A workspace that used a metric view as a source loses it from the picker. | Medium | Pick the underlying table. A saved metric-view pick is dropped on load with a note. |

## Validation evidence

Filled in before publish. Each row is a gate that must pass on the final head.

| Gate | Result |
|---|---|
| Notebook gate (0 missing) | pending |
| Backend suite | pending |
| App shell suite | pending |
| Build and wizard browser shards (4 shards) | pending |
| Release build A and B (determinism) | pending |
| Leak scan (commit and notes) | pending |
| Release check after publish (7 of 7) | pending |
| Customer-path install verify (6 of 6 per App) | pending |

## Upgrade and migration notes

- No change to the installer's three settings (warehouse, catalog, catalogs to read).
- A built App is granted USE CATALOG, USE SCHEMA and SELECT on its scope views at build time. Apps built before rc.1 keep their current grants until they are rebuilt.
- Metric views are not offered in any picker. A saved metric-view pick is dropped on load with a note.
- The version constant stays `v1.5.3`. The `-rc.1` suffix lives on the release tag.

## Commits

- rc.1 squash on dev: filled in at publish.
- Candidate head before squash: `236c5803f` (146 commits above `44e1a77bc`). Squash tree equals the candidate tree.

## Contributors

Co-authored with Isaac.
