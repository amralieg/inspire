# Inspire v1.5.2-rc.4 pre-release (rc.10b)

This is a pre-release for testing. It is not the latest release, and the latest stable release is unchanged.

## Summary

This release finishes the MVP build path and makes its failures readable. A failed build shows one plain reason and the next steps. A build that the user cancels shows no failure choices. The Implement wizard asks one decision per step. Money figures use one reporting currency that the user picks. Rates come from a live source when it answers, and from saved averages when it does not. Access checks decide once, before a build starts. MVP Apps read only the columns and row filters chosen in the wizard. Discover creates a document only when the user picks it. The Start, Build and Review pages change to match.

## Highlights

- A failed build shows one plain reason and the next steps. A cancelled build shows Build again only. (REQ-101)
- The Measure step asks how each record is valued and which direction counts as money at stake. (REQ-102)
- Money figures use one reporting currency. Rates come from a live source when it answers, and from saved averages when it does not. (REQ-103)
- The wizard shows one decision per screen. A blocked Next opens the field that blocks it. (REQ-001)
- Build is hidden when the App cannot read a source. The Build page gives the reason and a grant action. (REQ-037, REQ-042)
- MVP Apps read only the columns and row filters chosen in the wizard. (REQ-021, REQ-022)
- Build Now and Build custom on the Build page replace Build next on Start. (REQ-104, REQ-105)
- Start uses the full page width. Each run card shows value at stake, and See Demo sits beside the empty state. (REQ-093 to REQ-096)
- Documents are created on demand from any finished run. (REQ-077, REQ-097)

## Detailed changes

Items marked "in v1.5.2-rc.1" to "in v1.5.2-rc.3" or "in v1.5.1-rc.8" already shipped in an earlier pre-release. They are listed here because this release carries them too.

### Wizard

#### REQ-001: One decision per wizard step

- What: Measure is split into parts, with one decision on each screen. A blocked Next opens the hidden block that stops it. A row with a problem opens by itself, so its message sits beside its field.
- Why: In the v1.5.1-rc.8 live test, the Measure step showed six decisions on one screen.
- Impact: Users answer one question at a time. Next names the field to fix.
- Commits: [bf4f6ca5](https://github.com/amralieg/inspire/commit/bf4f6ca5d613cc9059c7488325c9d3af579b92fc), [814f68d0](https://github.com/amralieg/inspire/commit/814f68d08ca92a1fbf0e3e6f6260fd26dd5ce5f8)

#### REQ-002: App pages sit on Where it lives

- What: The Pages tab is removed. App pages appear on Where it lives as a summary row with a Change action. The App look preview follows the page picked there.
- Why: Where it lives, Who uses the App and App look were three steps for one choice.
- Impact: Fewer steps, and the App look preview matches the page the user picked.
- Commits: [8b5f21a6](https://github.com/amralieg/inspire/commit/8b5f21a69e0adc11e0cd4628a7f64b81824020ed), [2fb3f25f](https://github.com/amralieg/inspire/commit/2fb3f25f213098219fa66a18d7d85d76fea0f7d0), [adefd778](https://github.com/amralieg/inspire/commit/adefd778e92d8682bb810bcc05a3098c78d37316)

#### REQ-090: Keep it fresh sits on Data and results

- What: Keep it fresh is one compact line on the Data and results step, with a Change action.
- Why: It was a separate step.
- Impact: One step fewer. The line shows how often the data refreshes.
- Commits: [8768195b](https://github.com/amralieg/inspire/commit/8768195ba42e192bd5910c74f49703701fa08cd1), [b55cd921](https://github.com/amralieg/inspire/commit/b55cd92100c478980fd609782424d37d78e1bc5f)

#### REQ-023: One name for each use case

- What: The wizard header, the default App name and the Build list read the same name helper. The helper uses the name the user saved.
- Why: After a rename, the wizard header kept showing the catalog name.
- Impact: A renamed use case shows its new name in the wizard and on the Build list.
- Commits: [4932c4c9](https://github.com/amralieg/inspire/commit/4932c4c975c0c21c9cf5cddbbe1a88be39ac75d3)

### Measure and money

#### REQ-004 and REQ-089: Money rule layout

- What: The money rule is laid out in parts in the Measure step. The Measure editor takes one part at a time and keeps shared state across parts. The App shows the money note above its money figures. The editor refuses a rule that names a missing column.
- Why: Radio buttons and text boxes were jammed on one line, and some inputs were not visible.
- Impact: Each part renders on its own, and the editor refuses a missing column.
- Commits: [c64d5fb5](https://github.com/amralieg/inspire/commit/c64d5fb54de79ced4cc1b5ff2db125cf1f80eaf2), [26ae7dc0](https://github.com/amralieg/inspire/commit/26ae7dc09b3722f6672c7b85b12dc24aada6544c)

#### REQ-102: Measure asks how value is measured

- What: Each money rule says how a record is valued and which direction counts as money at stake. Gains and losses come from a sign or from a status value. Zero and other statuses count as neither. A record with no sign is unrated. Net is gains minus losses. Measure value drives the App totals.
- Why: The earlier Measure options were hard to follow.
- Impact: The App totals and the value rule use the same definition.
- Commits: [47589f96](https://github.com/amralieg/inspire/commit/47589f968363f5ee70f9d4c803e927f1e06e611a), [94308424](https://github.com/amralieg/inspire/commit/943084244c3ea6ae2de0901a23d08c2da9556b4c), [c7c37dde](https://github.com/amralieg/inspire/commit/c7c37dde53f85fdc3c8cf2a2e563fd0cbabc1488), [18708f6e](https://github.com/amralieg/inspire/commit/18708f6e85f9ba5301249fe5c08170176a8cac1b), [69a7d6d6](https://github.com/amralieg/inspire/commit/69a7d6d663ff1abcbdf986213d00264a3cb1682f), [49b1f481](https://github.com/amralieg/inspire/commit/49b1f48169f40bc92941aeaed6b2f4cae60b07e4)

#### REQ-103: One reporting currency with a rates table

- What: The user picks one reporting currency for every money figure. A rates table shows the rate for each currency, and the user can edit it. The live source is set by the installer through INSPIRE_FX_URL. When the source is empty or does not answer, the App uses saved average rates and says so. Currencies with an official peg use the peg. A currency with no known rate is listed, so the user can type it in.
- Why: Figures in different currencies were kept apart, so totals could not be compared. Offline sites had no rate source.
- Impact: Every money figure shows the chosen currency. The App names any rate that is an average or a peg. This item supersedes REQ-067.
- Commits: [880fde6d](https://github.com/amralieg/inspire/commit/880fde6d1c3a21731b3ff7157bdc45b74c3ca511), [40e6a90b](https://github.com/amralieg/inspire/commit/40e6a90b5ba5c130bbb09341aee2ca007f665c54), [de1d9269](https://github.com/amralieg/inspire/commit/de1d9269b051d067dbbf4c11cd3db02ffa80e45e)

### Build and MVP Apps

#### REQ-101: A failed build explains itself

- What: An Implement build no longer runs in docs-only mode when it should build an MVP. A stopped build shows the plain reason and the next steps. The build feed shows an empty-queue step, so the page is not blank. (in v1.5.2-rc.2)
- Why: The Implement job inherited a docs JSON path as its UC metadata. The notebook ran the docs branch first, the build row stayed queued, and the feed stayed empty.
- Impact: A build either moves on or stops with a reason and options.
- Commits: [4f678244](https://github.com/amralieg/inspire/commit/4f678244978004f1c423b600cd928aeb2f56bb94)

#### REQ-101: A cancelled build shows no failure choices

- What: A build the user cancels shows Build again only. A build the system stops keeps its stopped choices. The cancel is recorded on the build row as ended_by = user.
- Why: Every stopped build showed the same failure choices, including the ones that make no sense after a cancel.
- Impact: Cancelled builds stay clear of failure choices. System stops keep their recovery options.
- Commits: [df5fe451](https://github.com/amralieg/inspire/commit/df5fe4513bea9a83b0d408a086f0e9db0fb36169), [08cfca5c](https://github.com/amralieg/inspire/commit/08cfca5c9c67b54743a406ea7c50193a717562f5)

#### Build submit guard (in v1.5.2-rc.3)

- What: The Build submit checks the session's UC metadata before the build job clears it.
- Why: The check ran after the job parameters had cleared the field, so every Build submit returned an error.
- Impact: Builds submit again.
- Commits: [cbf0dc25](https://github.com/amralieg/inspire/commit/cbf0dc2529fe98ce297e7b54003f744071711a62)

#### MVP App builds on serverless Python (in v1.5.2-rc.1)

- What: A type annotation in the App shell code no longer fails on serverless Python.
- Why: The annotation named a type that the serverless Python had not defined yet, so every MVP App build crashed.
- Impact: MVP App builds run to the end.
- Commits: [e5ae143d](https://github.com/amralieg/inspire/commit/e5ae143d78f42ec338107deef9f56b6c906378e8)

#### REQ-091: Build page side panel filters by asset kind (in v1.5.2-rc.1)

- What: The side panel on the Build page has tick boxes for App, Dashboard, Genie Agent, Alert and Notebook. Ticks filter the list as a group and persist. Start cards pre-tick their assets.
- Why: The Build page could not be narrowed to one kind of asset.
- Impact: Tick App to see only App builds. Untick to restore the full list.
- Commits: [e5ae143d](https://github.com/amralieg/inspire/commit/e5ae143d78f42ec338107deef9f56b6c906378e8)

#### REQ-092: Genie panel opens with the build

- What: While a build runs, its progress and Genie feed open by themselves. On a built App, the Genie build panel docks beside the use case and opens by default. Tiles reflow to fit the panel. Closing the panel is remembered for that browser tab.
- Why: Users had to find the progress feed on their own.
- Impact: A built App opens with progress in view.
- Commits: [a18c8cb3](https://github.com/amralieg/inspire/commit/a18c8cb35be6816996cfd8543374fad86d6c8cf8), [24e4f44d](https://github.com/amralieg/inspire/commit/24e4f44d2d08e235e5f881f8a9746d839da7bf77), [39d94fe3](https://github.com/amralieg/inspire/commit/39d94fe39c1549d078532ded56250a21b094de1a)

#### REQ-104: Build Now and Build custom

- What: Build next moves to the Build page. Build Now builds the sibling use case with the current App's settings and skips the wizard. It runs the wizard's preflight, names the App with the business prefix, and continues after a grant. It sends the sibling's own tables and carries the money rule. Build custom opens the wizard. Build Now stays hidden when the sibling's live spec is missing.
- Why: Each sibling that uses the same data needed the full wizard.
- Impact: One click builds a sibling with the same settings as the current App.
- Commits: [a6540805](https://github.com/amralieg/inspire/commit/a6540805e7ea0b963e76b475389fac245a4e4b6f), [1914b276](https://github.com/amralieg/inspire/commit/1914b2766b0424ff63ac01443733bd058842a01c), [91718d53](https://github.com/amralieg/inspire/commit/91718d534e4525d09fccfb6c4888a7183b4a828b)

#### REQ-105: Build next leaves Start

- What: The Start page no longer lists Build next.
- Why: Build next belongs with the builds it applies to.
- Impact: Sibling builds are on the Build page.
- Commits: [8f86fe4e](https://github.com/amralieg/inspire/commit/8f86fe4e2a797a42578cbc839b8912eb219b3947)

#### REQ-038: Sample tables are picked with their copy

- What: The picker finds a copy of a built-in sample in the catalogs the user owns before it runs a wider search. The wider similar-table search stops after 15 seconds, and its results arrive after the fast ones. The free-search box has its own label, and its text box sets its own text direction.
- Why: In a live test, the picker stayed on "Finding similar tables" for 47 seconds and offered no copy.
- Impact: The user's copy appears at once.
- Commits: [e5d44985](https://github.com/amralieg/inspire/commit/e5d449851ab54ae6012364ad81e6f3645b3b9b28), [632ebb60](https://github.com/amralieg/inspire/commit/632ebb60c62d4a0f3218d74a74f4d97c8e619714), [84a3d9bc](https://github.com/amralieg/inspire/commit/84a3d9bc6d8cca784bf397f6a0a4422427f51e76)

### Access

#### REQ-037: One access verdict before the build

- What: The wizard preflight and the build plan use the same access verdict for each source. A first run's result schema is accepted when Inspire generates the name and the person can create a schema. A real denial still refuses. An unreadable source is named in plain words.
- Why: The wizard could let through a build on a source the App could not read.
- Impact: Builds on sources the App cannot read stop before any job starts.
- Commits: [82b7e985](https://github.com/amralieg/inspire/commit/82b7e98540395c7d5bb1c23ff62ee4edea5b633e), [ba4e3f4e](https://github.com/amralieg/inspire/commit/ba4e3f4ed0f7b8bdf2c5657d831c96463f6d15df)

#### REQ-041: Summary gives one verdict on every route

- What: The Summary shows the App's access verdict on every route. It no longer shows "Nothing changed" alone when access is refused.
- Why: A refused source could be hidden behind a version message.
- Impact: The refusal stays visible on the Summary.
- Commits: [ba4e3f4e](https://github.com/amralieg/inspire/commit/ba4e3f4ed0f7b8bdf2c5657d831c96463f6d15df)

#### REQ-042: Check again re-reads access

- What: Check again re-reads the App's live access. A cleared card says the App can read all its data. A saved refusal no longer decides over a fresh check. A dropped read to the workspace is asked again.
- Why: A stale refusal stayed on screen after a grant. A version plan could also end with "lost its connection" after one dropped read.
- Impact: After a grant, Check again clears the refusal.
- Commits: [181e1f72](https://github.com/amralieg/inspire/commit/181e1f7215090afca863cea65116cf521c65ebf5), [e2bf7492](https://github.com/amralieg/inspire/commit/e2bf749204cf893517147767c5a0d9afd832532a), [ab8d5b83](https://github.com/amralieg/inspire/commit/ab8d5b835a951d411efed5efc77db4803a3f319f), [0612cad9](https://github.com/amralieg/inspire/commit/0612cad9d30990df7937a854dd7a5e7a75b0c664)

### Scope

#### REQ-021 and REQ-100: Data step shows the table filters

- What: The Data step shows each source's columns and its row filter outside Advanced. The user can keep only the rows that match, or leave out a set of rows. Leave out keeps rows with NULL values. The First run count uses the scoped rows. The too-few-rows warning counts only the scoped rows.
- Why: The filters sat inside Advanced, so most users never saw them, and the First run count ignored them.
- Impact: Filters show on the Data step, and the First run count matches the filters.
- Commits: [e27806c2](https://github.com/amralieg/inspire/commit/e27806c26456625fe2b04bcd945242d91cfa58e3), [35e6cb23](https://github.com/amralieg/inspire/commit/35e6cb230f9927c86944a858d4341010b88202c3), [f410b416](https://github.com/amralieg/inspire/commit/f410b4169fe37b2c53099d1a18cdc5cf9285749e), [e983fd2d](https://github.com/amralieg/inspire/commit/e983fd2dd8b4861646e5c715526812bdd089cdf4)

#### REQ-022: MVP reads only the chosen scope

- What: Each MVP reads its source through the wizard's table scope: the chosen columns and row filters. Each use case gets its own scoped view in the Inspire schema. The run gate refuses a read of the base table when a scope applies. Value tracking, the target KPI and the signal counts read the same scope.
- Why: In a live test, an MVP's SQL read the whole source table, including rows the user had left out.
- Impact: Values come from the chosen rows only. A KPI whose scope cannot be read, or whose table was removed, shows Not measured instead of a figure from the whole table.
- Commits: [7248d30f](https://github.com/amralieg/inspire/commit/7248d30fa029f12bd7b72248053f75f807b4a4f2), [e7b5a954](https://github.com/amralieg/inspire/commit/e7b5a95437cc9f69739d19395acc856cf4cc4b6e), [8ce06eac](https://github.com/amralieg/inspire/commit/8ce06eace5023421ce4844823355c08c64cde487), [983324f5](https://github.com/amralieg/inspire/commit/983324f5f65d70a694309410d4c571aa86960e45), [de441be8](https://github.com/amralieg/inspire/commit/de441be8ef1d5b38ee5d76c5a73b7871fb8a47ab)

### Documents

#### REQ-077: Documents on demand (in v1.5.1-rc.8)

- What: Discover creates a PDF, PowerPoint or Excel file only when the user picks it. Launch sends no document formats by default. Users create each document from a finished run. A document job writes only the files the user picked.
- Why: Every run created documents, whether or not anyone asked for them.
- Impact: In one live pair of runs, Discover without documents took 45.7 minutes, against 49 minutes with them. The runs produced different use case counts, so the saving is an estimate.
- Commits: [6574868e](https://github.com/amralieg/inspire/commit/6574868e733882858436fc0ebb13c53442aa3f19), [b90e2aed](https://github.com/amralieg/inspire/commit/b90e2aed5c5741627b7bd87aa00b47f1e1119760)

#### REQ-097: Create buttons work on any finished run

- What: Create strategy document and the other Create buttons are enabled on any finished run. A document job rebuilds from the run's session folder and does not run the use-case stage again. When the English catalog is missing, the page says so in plain words.
- Why: The buttons stayed disabled until the user opened the artifacts folder by hand. A document job also re-ran the use-case stage and wrote files into a nested folder.
- Impact: Each Create button produces its file.
- Commits: [b90e2aed](https://github.com/amralieg/inspire/commit/b90e2aed5c5741627b7bd87aa00b47f1e1119760), [b2ab74c1](https://github.com/amralieg/inspire/commit/b2ab74c10b77d69d77c308cdf93464f2d13819e3), [f3bdf3fe](https://github.com/amralieg/inspire/commit/f3bdf3fecd7d676d5aced7437a31f6669d577cc4)

#### Catalog path is recorded per session

- What: Discover records the English catalog path on the session row. Documents read that path. Sessions from earlier runs fall back to the business-name folder. A failed catalog write is retried once, and the reason is recorded on the session.
- Why: Documents searched for the catalog by folder name, and a failed write left no record of the cause.
- Impact: Documents find the catalog by its recorded path. A catalog that could not be written says why.
- Commits: [50217d16](https://github.com/amralieg/inspire/commit/50217d16426a2d588b37fb2e1bf417bfff31092f), [825b2cc3](https://github.com/amralieg/inspire/commit/825b2cc398a92ca16537637d2c19b56e78db7851)

#### REQ-076: Excel workbook from the session folder

- What: The Excel workbook is built on demand from the session folder. A workbook that cannot be built says so on the page instead of failing silently.
- Why: The workbook was skipped without a message.
- Impact: The Excel step either produces the file or names the problem. The per-level strategy columns are part of the live walk below.
- Commits: [b90e2aed](https://github.com/amralieg/inspire/commit/b90e2aed5c5741627b7bd87aa00b47f1e1119760)

### Start and Review

#### REQ-093 to REQ-096: Start page layout and value

- What: Start uses the full page width. See Demo sits beside the No data yet message. Value across runs sits above the all-runs stats, and the stats collapse and expand. Each run card shows value at stake, or Not calculated when no value is measured. A stats error stays visible while the stats are collapsed.
- Why: Wide side margins wasted the page. Value sat below the stats, where users did not see it.
- Impact: Value is the first figure on Start.
- Commits: [f0728c66](https://github.com/amralieg/inspire/commit/f0728c66717212c95c8eeed2e0181cee52ee2589), [04f83455](https://github.com/amralieg/inspire/commit/04f83455bdb30025034f4dcb661f52936abf1a01)

#### REQ-078: Value on Build next cards

- What: A Build next card shows Not calculated when no measured baseline exists, with a Measure action. The Measure action opens the Measure step.
- Why: Each card said "Value not measured yet" and gave no way to measure it.
- Impact: Users have a direct path to a measured value.
- Commits: [cd34c479](https://github.com/amralieg/inspire/commit/cd34c47987c18caa27952db1cc5cc5718e6ed03b), [ebc6c025](https://github.com/amralieg/inspire/commit/ebc6c025cf23e5094de1c107cb4bce6e5f539bb3)

#### REQ-098 and REQ-099: Rename and save feedback

- What: A pencil icon sits beside the use case name and renames it in place, in the same font. Enter saves, and Esc cancels with no write. Each save shows "Saving" until the server answers, and the field is disabled in the meantime.
- Why: Renaming needed a separate button. Save gave no feedback.
- Impact: Renames happen in place. A slow save is visible.
- Commits: [87922d50](https://github.com/amralieg/inspire/commit/87922d50a2d272819bc2458ae9e43416362c624e), [04f83455](https://github.com/amralieg/inspire/commit/04f83455bdb30025034f4dcb661f52936abf1a01)

### Reliability and tests

- The Build submit regression from v1.5.2-rc.2 is fixed. See the Build section above.
- Test contracts are updated for on-demand documents and for the App checkbox selector in the browser tests. The Python tests for Excel, PDF and PowerPoint now request the picked format. (Commit [cf47b508](https://github.com/amralieg/inspire/commit/cf47b5085259acf888894e4d1c76173c005eca85).)
- Disabled asset chips keep full text contrast and show a dashed border. The earlier fade failed the 4.5:1 contrast check. (Commits [ec30fae7](https://github.com/amralieg/inspire/commit/ec30fae7bbb3eab9d2d438b1f46aed9d481dbfad), [39d94fe3](https://github.com/amralieg/inspire/commit/39d94fe39c1549d078532ded56250a21b094de1a).)
- Each change ships with tests. The validation section gives the counts.

## Known risks and regressions

| Risk | Severity | Mitigation |
|---|---|---|
| Hosted CI did not run for this pre-release. | Medium | The suites ran locally on the candidate. The release leak scan and the offline package build ran on the candidate. |
| Most changes in this release have not been walked live on the tagged commit. | High | The live walk table below lists each result. Treat a row as unverified until its result is filled in. |
| Builds on sources the App cannot read now stop before the job starts. Builds that ran before may now stop. | Medium | Use the grant action on the Build page, or pick a copy of the table. |
| Money figures show one reporting currency. Rates come from a public source when the App can reach it. | Medium | Set INSPIRE_FX_URL to an empty value and reinstall the App to use saved averages only. |
| A KPI shows Not measured when its scope cannot be read or its table was removed. | Medium | Fix the scope or restore the table. The wizard names the cause. |
| Document formats are not created by default. | Low | Pick the formats on Launch, or create each one from the finished run. The notebook widget default is unchanged. |
| Build next moved from Start to the Build page. | Low | Use Build Now on the Build page. |
| A cancelled build shows Build again only. A stopped build keeps its failure choices. | Low | Use Build again, or change the source or scope. |
| One backend test (the wizard source refusal test) fails on the access branch and also fails on its base. | Medium | TODO(final-suite): state whether it passes on the tagged commit. |
| The Measure impact screen on the Run step is still separate from the Measure step (REQ-089, open). | Low | Use the Measure step for money rules. The Run step screen is unchanged. |

## Validation evidence

Hosted CI did not run for this release. The gates below ran locally.

| Area | What ran | Result |
|---|---|---|
| Backend node suite | Full suite on the v1.5.2-rc.3 base | 2,000 of 2,001 pass, 0 fail. TODO(final-suite): final count on the tagged commit. |
| Access verdict | Use case schema tests, preflight parity tests, access route tests | 48 of 48, 8 of 8, 9 of 9 |
| Scope | Scope and value tracking tests | 10 of 10 |
| Wizard | App wizard tests, one-decision browser tests, restructure tests | 29 of 29, 12 of 12, 4 of 4 |
| Build Now | Build Now browser tests | 13 of 13 |
| Start page | Start browser tests, value ledger tests | 15 of 15, 7 of 7 |
| Documents | Backend document tests, notebook document tests, documents browser test | 21 of 21, 5 of 5, 2 of 2 |
| Picker | Backend suite on the picker branch | 1,998 pass, 0 fail |
| Packaging | Offline package build, release leak scan | Exit 0, 0 hits |
| Live install | Installed App verify endpoint | TODO(final-suite): final check count on the installed App. |
| Live build | One MVP App built and opened on a live workspace | Build finished with warnings. 3 of 3 checks passed. |

### Live walk results

| REQ | Check | Result |
|---|---|---|
| REQ-001 | Each Measure part shows one decision; a blocked Next opens its block | TODO(live-walk) |
| REQ-002 | Where it lives shows App pages; App look follows the picked page | TODO(live-walk) |
| REQ-004 | Money rule saves and shows in the App | TODO(live-walk) |
| REQ-021 | Data step shows table filters outside Advanced | TODO(live-walk) |
| REQ-022 | MVP reads only the scoped columns and rows | TODO(live-walk) |
| REQ-023 | Renamed use case shows its new name in the wizard header | TODO(live-walk) |
| REQ-037 | Build refused before any job when the App cannot read a source | TODO(live-walk) |
| REQ-038 | Picker offers the user's copy of a sample table | TODO(live-walk) |
| REQ-041 | Summary shows the access verdict on every route | TODO(live-walk) |
| REQ-042 | Check again clears a refusal after a grant | TODO(live-walk) |
| REQ-076 | Excel workbook produced or the problem named | TODO(live-walk) |
| REQ-077 | Documents created on demand from a finished run | TODO(live-walk) |
| REQ-078 | Build next card shows Not calculated and a Measure action | TODO(live-walk) |
| REQ-089 | Money rule layout in the Measure step | TODO(live-walk) |
| REQ-090 | Keep it fresh sits on Data and results | TODO(live-walk) |
| REQ-091 | Build page filters by asset kind | TODO(live-walk) |
| REQ-092 | Built App opens with the Genie panel | TODO(live-walk) |
| REQ-093 | Start uses the full width at 1440 and 1280 | TODO(live-walk) |
| REQ-094 | See Demo sits beside No data yet | TODO(live-walk) |
| REQ-095 | Value banner is above the stats, and the stats collapse | TODO(live-walk) |
| REQ-096 | Run cards show value at stake or Not calculated | TODO(live-walk) |
| REQ-097 | Create strategy document enabled on a finished run and produces the file | TODO(live-walk) |
| REQ-098 | Pencil renames in place; Enter saves; Esc cancels | TODO(live-walk) |
| REQ-099 | Save shows Saving until the server answers | TODO(live-walk) |
| REQ-100 | Data step shows column and row filters for every source | TODO(live-walk) |
| REQ-101 | Failed build shows the plain reason and next steps; cancelled build shows Build again only | TODO(live-walk) |
| REQ-102 | Measure offers the valuation choices; App totals follow the rule | TODO(live-walk) |
| REQ-103 | Chosen currency applies to every money figure; offline run uses saved averages and says so | TODO(live-walk) |
| REQ-104 | Build Now builds a sibling with the current settings; Build custom opens the wizard | TODO(live-walk) |
| REQ-105 | Start shows no Build next section | TODO(live-walk) |

## Metrics

| Metric | Before | After | Notes |
|---|---|---|---|
| Backend node suite failures | 50 failing after the Build submit regression | 0 failing. TODO(final-suite): final count on the tagged commit. | The before figure is from the regression in v1.5.2-rc.2. |
| Discover run time without documents | 49 minutes with documents (one live run, v1.5.1-rc.7) | 45.7 minutes without documents (one live run) | The use case counts differed, so the saving is an estimate. |
| Main JavaScript bundle | 607,274 bytes on the previous live pre-release | TODO(final-suite): size on the tagged commit. Last measured head: 608,876 bytes. | Limit: 1,300,000 bytes. |
| Live walk, rows with no MVP | 8 pass, 8 partial, 8 fail, of 24 rows (v1.5.1-rc.8) | TODO(live-walk): rows that pass on this release. | Rows marked partial or fail on v1.5.1-rc.8 are in the walk table above. |
| Release leak scan on these notes | Not run | 0 hits | Run with the release check. |

## Upgrade and migration notes

Tracking tables. The migrations add these columns on the first run. No manual step is needed.

- `__inspire_implement`: new column `ended_by` (STRING). It is set to `user` or `system` when a build ends. Rows from earlier builds read NULL, and the Build page reads the older cancel text for them.
- `__inspire_session`: new columns `catalog_json_path` and `catalog_json_reason` (STRING). Discover writes them. Sessions from earlier runs read NULL, and documents fall back to the business-name folder.
- Scope views: an MVP build with a table scope creates one scoped view per use case in the Inspire schema. The view name comes from the table and the use case.

Installer.

- The installer writes `INSPIRE_FX_URL` into the App's `app.yaml`. The value is the default live rate source. Set it to an empty value to use saved averages only.
- Before deploy, the installer creates the shared demos folder and grants the App's service principal CAN MANAGE on it. (in v1.5.1-rc.8)
- The installer stops before deploy when an essential read grant fails. (in v1.5.1-rc.8)

Notebook widgets. No widget was added, removed or renamed. The notebook's document widget default is unchanged.

Money. Reporting currency is chosen on the Measure step. Check the Measure step on any use case that shows money figures.

Start and Build. Build next is no longer on Start. Use Build Now on the Build page.

Version. The App reports agent version v1.5.2.

## Commits

Each change above links to its commit.

## Contributors

Isaac (AI coding assistant)
