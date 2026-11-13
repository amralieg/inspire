# Inspire v1.5.0

Inspire v1.5.0 is about trust in what Inspire builds. In v1.4.0 an MVP build could still fail late with a vague error, a generated App's chat could only pass questions to a Genie Agent that answered with SQL, and a vibe such as "add a chart, keep the rest" could quietly change parts the user never named. This release makes MVP builds end with a clear outcome every time, puts a Genie agent inside every generated MVP App that reads the page and acts on records with your confirmation, splits Discovery into Standard Discovery and AI Enhanced Discovery, extends the optional strategy framework so use cases bind to your own levels, sponsors and KPIs, tightens the use case gates against overfitting to what a table already holds, and checks every vibe ask (add, remove, keep the rest) against the built part itself. It covers 96 commits on `dev` since v1.4.0 (353 files, 30,588 lines added, 17,367 removed) and ships the agent notebook at 5,374,864 bytes, down from 6,036,954 before the translations moved out.

## Highlights

- **MVP builds end with a readable outcome.** Genie Code finds a working model route before the build starts, a preview run always ends with a readable outcome, and a failure that repeats stops instead of burning attempts. A failed build now offers clear choices instead of a support ticket.
- **A Genie agent inside every generated MVP App.** The App has a chat agent that answers from the page's own KPIs, splits a KPI by the page's filters, finds and opens records, and proposes record actions you confirm. Page actions it takes can be undone.
- **Record actions on every deciding page.** Rows open a record panel with Mark done, Not an issue, Snooze and Ask Genie to fix, and you can act on all matching records at once. A retried or replayed action writes nothing twice.
- **Standard Discovery and AI Enhanced Discovery.** Both modes read bounded aggregates to decide each use case. Standard Discovery keeps every measured number away from the AI; AI Enhanced Discovery shows the AI the aggregates. Standard Discovery is the default.
- **Strategy framework.** Launch has an optional Strategy section with your own level names, a priority level and a paste box for a list or table. Use cases bind to your strategy entries, sponsors and KPIs, and Results filters by each level and KPI.
- **Vibes do what you asked and nothing else.** Add, remove and keep-the-rest asks are each checked against what was built. A remove is done only when the element is gone, an add allows only new elements of the kind and count asked for, and an ask for data the tables do not hold is held before Genie with a plain reason.
- **Less overfitting in Discovery.** A use case that rebuilds a model output its main table already holds, or proposes Process Mining on a table with no case path, stays below the bar with a plain reason.
- **Arabic reads right to left.** The review page and generated Apps take text direction from the text itself, and counts in messages group their thousands.
- **Numbers agree across page, Genie and agent.** Records are counted once, fan-out joins are sent back to the builder, and page KPIs are written into the Genie space with their exact queries.

## Detailed changes

Each entry lists the change, why it was needed, and what you now see. Commit links point to `amralieg/inspire`.

### Discovery

**P1.5-01 Standard Discovery and AI Enhanced Discovery** ([288977e3](https://github.com/amralieg/inspire/commit/288977e3701b20fa7111cd95be958ba19d8e0a48), [f07c6d83](https://github.com/amralieg/inspire/commit/f07c6d8358a79e17442f950659657fafb32647d3), [2b84f56f](https://github.com/amralieg/inspire/commit/2b84f56f69b39f5c18ad531824ebc04b1da9aeae))
- What: both modes read bounded aggregates through `DeepEvidence` to decide each use case. Under Standard Discovery, `InspireAIGate` masks every measured number in `AIAgent._call_ai_query`, so no aggregate reaches a prompt. A use case short of a hard data minimum is dropped with its reason; must-haves and the strongest use case of a named domain are kept and flagged. Q5 requires a measurable outcome for decision kinds, and informational kinds are labelled. New rules R61, R62 and R252 to R254.
- Why: the old Standard mode read no data at all, so it kept use cases the data could never serve, while the old Deep mode was the only way to get a data check.
- Impact: Launch and the home page show Standard Discovery (recommended) and AI Enhanced Discovery, with an Informational chip and readiness counts in both modes. Legacy Standard and Deep values map to the new names. The document label that said "Deep discovery: Inspire read aggregates..." now reads "Inspire read aggregates from the tables in scope...", and a run that read no data has its own label.

**P1.5-02 The data minimum and value gate run in both modes** ([2976b8e1](https://github.com/amralieg/inspire/commit/2976b8e138825eb2dd027d29066221468bc6ee1a))
- What: the discovery signal record keeps the columns it counted, so the build recounts the live data with the same columns before Genie starts. `_drop_low_stake_use_cases` now runs in both modes; under Standard Discovery the KPI value is measured privately and never stored on the KPI.
- Why: a build could start on data that had shrunk since discovery, and the value gate skipped Standard runs.
- Impact: a build short of the minimum is refused before Genie with three choices: lower the setting, rebuild once the data reaches the minimum, or build another use case. A KPI filter value the data lacks is refused in both modes.

**P1.5-03 A use case that rebuilds an existing output stays below the bar** ([514fd159](https://github.com/amralieg/inspire/commit/514fd159ce183f8ad7704a08713f296ba74d828e), [a26ac085](https://github.com/amralieg/inspire/commit/a26ac0858c6016794504e94f2fff383e45acf8f4))
- What: generation rule 5, the D9 weak list and a new Q5 T3 check flag a use case whose technique produces bounds, an anomaly flag, a similarity match, a recommendation, a cluster, a forecast or a prediction that a column of its main table already holds. The family sets now come from the technique registry.
- Why: a live audit found use cases that trained a model for values the source view already held (similarity ids and scores, lower and upper bounds). That is overfitting to the schema, not new value.
- Impact: such use cases stay in the catalog below the bar with a plain reason, never removed. A use case the generation instructions ask for is skipped by the check. The event-log and existing-output technique sets are now built from the technique family registry, and a technique name no family labels raises an error at load instead of silently matching nothing.

**P1.5-04 Process Mining needs a real event log** ([8d09a0a9](https://github.com/amralieg/inspire/commit/8d09a0a9b19af71d6ab4197efd7dc627d23e76ff), [c8ea5ab2](https://github.com/amralieg/inspire/commit/c8ea5ab2fdf8f9885a8829df96007cc41821d1ab), [ce8ebd9c](https://github.com/amralieg/inspire/commit/ce8ebd9c71b64fd736f8c7a913ef595bb9502afd))
- What: Q3 R14 asks each cited table for a case id, a step column and an event time, with many rows per case or two milestone times that are not last-change stamps. `kinds.json` gives `process_mining` an `event_log` grain, checked by the same test in the kind checklist, the gate and the demo-data probe. A later change gives the other path kinds (`journey_path`, `next_event`) the same grain, and the registry check accepts the case id, step and event time roles from either the required or the optional role list.
- Why: a live run proposed Process Mining on a table with one row per ticket and its current status, where no case path exists.
- Impact: status-snapshot tables no longer get Process Mining. A user who forces Process Mining still wins and the skip is logged.

**P1.5-05 A use case you name ships under that name** ([a0f2b046](https://github.com/amralieg/inspire/commit/a0f2b04698ba2e0a7504cd33ab3b32204bf42055), [f89988ba](https://github.com/amralieg/inspire/commit/f89988ba78117f5c939b87096f069c9129c6cff9))
- What: the generation-instruction interpreter now returns a `name` field for each use case request (capped in length, spacing cleaned) next to its ask and minimum count. The strongest member that serves the request takes the name word for word before the catalog is written, headline rewrites keep it, and dedup keeps the request tag on the survivor. When no use case serves the request, Inspire generates exactly one through the catch-all generator on the closest tables and passes it through the quality and integrity gates and the combined scorer.
- Why: requests carried only an ask and a count, so a use case you named was free to be reworded by headline rewrites, and a request no generated use case matched ended as a warning only.
- Impact: a named use case appears in the catalog under your name. Only when generation fails is it warned and listed in the run summary.

**P1.5-06 Leading-indicator use cases need weeks of history** ([e5a4bc10](https://github.com/amralieg/inspire/commit/e5a4bc101b434f9bb7ebac04adc9505d496701f4))
- What: an explain use case whose decision page is a forecast cockpit runs a lead check (`signal_min_lead_weeks`, default 8) instead of counting distinct days as groups.
- Why: a few weeks of daily rows passed the group count while giving no lead time to forecast from.
- Impact: such use cases are refused before Genie with the usual choices when history is too short.

**P1.5-07 Gate logs say failed, not dropped** ([0c70faef](https://github.com/amralieg/inspire/commit/0c70faefa573385f4ac0ed5ab58b6836648704b8))
- What: Q3 and Q5 log failing use cases as failed.
- Why: a metadata-only run logged "dropped 49 of 49" while it kept all 49 below the bar.
- Impact: the log matches the catalog.

**P1.5-08 Data Classification tags count as personal data** ([4d1ec1bb](https://github.com/amralieg/inspire/commit/4d1ec1bb9b6a8f1258a87917a18051eca038ea5f))
- What: the one personal-data tag pattern, shared by the agent (`DEEP_PII_TAG_RE`) and the App (`PERSONAL_TAG_RE`), now also matches tag keys that start with `class.`.
- Why: Databricks Data Classification writes key-only tags such as `class.email_address` or `class.credit_card`. The old pattern looked only for words like pii, personal or sensitive, so a classified email or card column could be picked as the result key.
- Impact: such columns are never the result key in the wizard default, its key options, the submit check or the notebook guard. Tags like `class` = internal, `business.class` or `subclass.*` are not affected.

### MVP build

**P1.5-09 Genie Code finds its route before a build** ([a5925bab](https://github.com/amralieg/inspire/commit/a5925bab09dd40e96dbe7d0d1e3d51ba7c04e824), [07d1806d](https://github.com/amralieg/inspire/commit/07d1806d50848e963372f5e65bc8ef5259a814b7))
- What: before a build, the agent sends one short request ("Reply with the single word OK") to each candidate until one answers. It tries the Codex route first, with the default Genie Code model and then every model that route lists. Next it tries the Claude Sonnet and Opus models the Anthropic route lists, newest first, called through the MLflow responses path with web search off and the reply schema written into the prompt. A route that only timed out or was busy is used only when nothing else answered. `GenieCodeRunner` carries the chosen route, and a route refused mid-build is swapped for the next one in the following round. The App runs the same check on Start MVP and on every submit, with at most 3 probes per route, a 15 second deadline and a 10 minute cache. Models named gpt-oss are never tried because they reject `parallel_tool_calls`.
- Why: in v1.4.0 the agent looked only at the Codex route's model list. A workspace that served Genie Code only a Claude model on the Anthropic route had no route at all. The build then started anyway and stopped once Genie began.
- Impact: when no route answers, "Inspire builds the MVP" is turned off with the models tried, the reason and the admin fix, and a submit returns 409 instead of starting a build that would fail. "I will build it myself" (the notebook) is still offered. A check that could not finish does not block the build. Discover records the verdict as its Genie Code check step.

**P1.5-10 Preview runs always end with a readable outcome** ([20f18d2a](https://github.com/amralieg/inspire/commit/20f18d2af9f0f7bab54a3b99c12558d67f966675), [830463b0](https://github.com/amralieg/inspire/commit/830463b02aeaf5296e265896afa91d3dc795818c), [64802a5c](https://github.com/amralieg/inspire/commit/64802a5cd95ce9513b656d584347cbaf38392597))
- What: Genie cells are checked statically (`run_use_case` exists, takes no required args, returns an outcome on every path, never exits the notebook). An exception or off-format return becomes "stopped without writing" with a traceback summary. The outer attempts stop when the same failure returns after a rebuild. When `run_use_case()` raised, the stopped mark now records the error it raised (the `__cause__`), not the `InspireOutcomeMissing` wrapper; the run still raises the wrapper with that error as its cause. The run-scope source a built notebook inlines reads the technique table through `INSPIRE_TECHNIQUE_RECORDS_LOADER` and fails with "technique table is not loaded" when it has none.
- Why: some failures surfaced as an unreadable outcome, and the App showed "The run stopped on InspireOutcomeMissing" instead of the real error. Identical failures repeated until attempts ran out. The inlined run-scope source also called `_inspire_kinds()`, a helper that exists only in the agent notebook, so a built notebook could not resolve it on its own.
- Impact: the App names the real cause, repeated failures stop early, and a built notebook no longer depends on an agent-only helper.

**P1.5-11 A failed build offers clear choices** ([fa7b5ce1](https://github.com/amralieg/inspire/commit/fa7b5ce17d71e79e535a3e0bf0f5ec22dda3c7ca), [4c5879df](https://github.com/amralieg/inspire/commit/4c5879dfbfde67edc520fac09d6c547a760fa4e2), [aff012bc](https://github.com/amralieg/inspire/commit/aff012bc3fa1da10f809bd0a1d3409aec1870f93))
- What: the failure panel has two parts, "What Inspire tried" (each repair round with its error and why it stopped) and "What you can do now". When the same failure came back, Try again is dropped with the note "Trying again as it is would fail the same way". The choices are a smaller first run (the preview cap divided by 5, not offered when the first run is already one entity), a simpler technique, the Genie Code notebook to run yourself, or an ask in your own words. Each choice goes through the same checked submit. One `genieNotebookRequest` builds the notebook request for both the wizard and the panel. A run you stopped yourself (cancelled) shows Try again only.
- Why: the panel pointed to a support ticket, and Try again resent a version that had already failed the same way twice.
- Impact: every failed build has a next step you can take yourself, and a version that failed twice is never sent again unchanged.

**P1.5-12 Data groups and First run are two settings** ([d4bdae20](https://github.com/amralieg/inspire/commit/d4bdae20f5cf79ab8fe413b02b19602823979dd6), [f90184e5](https://github.com/amralieg/inspire/commit/f90184e50dba9a4b2614da7afa3b4a96fc088fca), [a57229d4](https://github.com/amralieg/inspire/commit/a57229d421e293246d53992d4caf606b438c3b4a), [5405b152](https://github.com/amralieg/inspire/commit/5405b152a5e82e88ac8c43623c54466391eb6764))
- What: the Grouping setting is renamed Data groups, and the wizard asks Data groups and First run as two steps, each with its own Save button. A new `technique_records` table in `kinds.json` says, for each of the 36 techniques, whether it works in groups, on each record alone, or on all records together. It replaces the keyword lists (anomal, forecast, classif and so on) that were matched against the technique name. The wizard lists every group of the chosen Data groups with its size from `/api/grouping/profile`. The default First run is about 1,000 records. A records first run on the whole data says it covers one group.
- Why: in v1.4.0 a table with 1,000 records or fewer defaulted to a first run of everything. Whether grouping applied depended on substrings of the technique name. One step mixed how the data is split with how much of it the first run uses.
- Impact: the first run never defaults to everything. A technique missing from the table does not use Data groups and says so. Custom SQL stays refused, as in v1.4.0. Saved v1.4.0 settings stay readable: a saved First run of all is kept, one saved group reads as the One group choice, and saved SQL is refused in the App. "Several groups" no longer shows a count when only one group is picked.

**P1.5-13 Data and privilege checks stop the right output** ([e5a4bc10](https://github.com/amralieg/inspire/commit/e5a4bc101b434f9bb7ebac04adc9505d496701f4))
- What: a privilege the build lacks on the use case's own data stops that output at once with the GRANT to run and the object owner. Sharing grants source tables that a dashboard or Genie Agent reads with viewer credentials.
- Why: a missing privilege sent the build back to Genie every round.
- Impact: the rest of the MVP builds, and the message names the grant.

**P1.5-14 Genie change notes and companion tables** ([8f5a07ce](https://github.com/amralieg/inspire/commit/8f5a07cec4ecd2318517499f6642097192aa53b8), [718536cc](https://github.com/amralieg/inspire/commit/718536cc3d9111f145538ce9689ec2765a48013d))
- What: Genie's change schema gains a cause (`data_shortfall`, `rule`, `other`), and a shortfall is reconciled with the latest readiness count. The `__signal` companion is filled from history, and a one-period preview window is never a reason to skip a table of periods.
- Why: notes said Genie found 0 rows when the same build counted 61, and monitor companions were skipped on preview windows.
- Impact: change notes tie to a shortfall only when it caused the change, and skip reasons are reported.

**P1.5-15 Build modes named once** ([d04a39c8](https://github.com/amralieg/inspire/commit/d04a39c8f979a661f720af8fcc74be8cdc455ee8), [30fcf5a4](https://github.com/amralieg/inspire/commit/30fcf5a48e3719d53bf3d5861c00d048975e66ca))
- What: the Choose step's "Full MVP" and "Notebook only" are renamed "Inspire builds the MVP" and "I will build it myself" (`MVP_MODE_LABEL`, `NOTEBOOK_MODE_LABEL` in `implementWizard`), with new descriptions. Every page hint and the Genie Code messages in the agent and the App use the same two constants.
- Why: the labels described the output (an MVP or a notebook), not who does the work, and each screen wrote them out on its own.
- Impact: the same words everywhere. Saved builds are not affected; only the labels changed.

### App shell and Genie agent

**P1.5-16 Genie agent for generated MVP Apps** ([ac5c36dd](https://github.com/amralieg/inspire/commit/ac5c36dd274dbb64d3ca419613686bf74a94c12d), [bd7efe04](https://github.com/amralieg/inspire/commit/bd7efe045c1fc92cc00385d4382787a8b9df3d77), [f548c052](https://github.com/amralieg/inspire/commit/f548c0521ae9408585caac52cc4c4d0178220c6b), [8715ed3f](https://github.com/amralieg/inspire/commit/8715ed3fbc32bc433639494fc2b0ddfda04a5a8b), [57f5a501](https://github.com/amralieg/inspire/commit/57f5a501db5ad0bab356e949108d8139164e15c5))
- What: a new `shell_agent` module behind four App routes (`agent/status`, `agent/ask`, `agent/turn`, `agent/feedback`). It picks a chat model from the models Unity Gateway lists and the ready chat serving endpoints, newest first, or from an optional `agent.models` App setting (up to 10). It runs a tool loop over `ask_genie`, `change_view`, `find_records`, `read_record`, `similar_records` and `propose_action`; `split_kpi` was added later (see P1.5-18). A topical guard decides scope first. Limits per turn: a 1,000 character question, 6 tool steps and 60,000 tokens. Everything the App reads is passed inside `<data>` and the prompt says to treat it as values, never as instructions. `change_view` sets filters, ranges, sorts, chart types or opens a page or record, and you can undo it. `propose_action` saves nothing: it shows a card that lists every affected record (at most 50), and only your Confirm click writes, with Undo after. Reopen goes one record at a time through the records undo route. Your rating of an answer is passed on to the Genie space.
- Why: in v1.4.0 the App's chat sent every question to the use case's Genie Agent, which could only answer with SQL. It could not read the page, change the view or act on records.
- Impact: every generated App has an agent panel that answers from the page and its records and asks before it changes anything. When the workspace serves no chat model the App can use, the panel falls back to Genie Agent answers and says why.

**P1.5-17 One scope decision in the App agent** ([f4ae11fb](https://github.com/amralieg/inspire/commit/f4ae11fb99481cd971a5b11d6ea806a106135372))
- What: the topic guard is the single scope decision. The main model is told every table and column the use case reads, source data included, is in scope.
- Why: the main model had its own off-topic rule and refused in-scope questions about source data.
- Impact: fewer false refusals, and the turn state never contradicts the reply.

**P1.5-18 Page numbers agree across page, Genie and agent** ([4817472a](https://github.com/amralieg/inspire/commit/4817472a9d69ed331c28de90d4546213b35c57eb), [bacd72fc](https://github.com/amralieg/inspire/commit/bacd72fc6c577f0d4f9933c7d1ffe090b9959540), [bbc4ac92](https://github.com/amralieg/inspire/commit/bbc4ac922110720b5196b82952445b780bce49d2), [f934f7c8](https://github.com/amralieg/inspire/commit/f934f7c8b9989a2554c1de00c814d439bc77632c))
- What: the agent context carries the page KPIs read at your filters and prefers the page value when Genie disagrees. Each KPI is written into the Genie space with its exact query and its split by the page's category filters, re-synced on rebuilds and removed on take-out. Page KPIs are never taken from an older saved copy built in an earlier version.
- Why: the agent rephrased "how many failed records" into "how many records", so Genie's correct count of all records was reported as the failed count. A KPI split by district ranked a district with zero failing records first. A table swap gave Genie the old page's KPIs.
- Impact: the page, Genie and the agent give the same number for the same question.

**P1.5-19 Records are counted once and fan-outs go back to the builder** ([8c9679fd](https://github.com/amralieg/inspire/commit/8c9679fd42b3380c91df2ce87e4fef8d63e0b783), [a44c5154](https://github.com/amralieg/inspire/commit/a44c515413b2860a54bca4bfd1353f1f84641b35), [4817472a](https://github.com/amralieg/inspire/commit/4817472a9d69ed331c28de90d4546213b35c57eb), [8f44b789](https://github.com/amralieg/inspire/commit/8f44b789c9b245c11a5ae6f35316c80d03851acc))
- What: a page measure summed over a per-record fan-out join, and record counts with `COUNT(*)` over a many-side join, are sent back. Every Genie space whose join specs tag a one-to-many or many-to-many join from the output table gets a grain instruction, and grounding rejects example SQL that sums a result column over such a join (sqlglot, loaded from the Inspire assets). A Genie measure, filter or example named like a page KPI that counts another population is fixed or dropped (`[GENIE-KPI-COLLISION FIRED]`).
- Why: joins to tables with many rows per record doubled numbers on pages and in Genie answers.
- Impact: totals and counts stay at the record grain.

**P1.5-20 Driver and pareto charts** ([bbc4ac92](https://github.com/amralieg/inspire/commit/bbc4ac922110720b5196b82952445b780bce49d2), [89ab87fb](https://github.com/amralieg/inspire/commit/89ab87fbd3f94b89b6f6f5a47381885d1ec467d3), [b886b672](https://github.com/amralieg/inspire/commit/b886b67200d889722505df54fb22b0ff67358d81))
- What: driver charts grouped by per-record reason text (one bar per record) go back to the builder. A pareto ranked by the records themselves passes the concentration check and is checked for a fan-out instead.
- Why: driver charts with one bar per record said nothing, while valid record rankings were sent back.
- Impact: driver charts group by a shared category; record rankings stay.

**P1.5-21 Record actions on every deciding page** ([fb1216ec](https://github.com/amralieg/inspire/commit/fb1216ecdc078b633bbe62f17870c85720a199d7), [8fb7cc72](https://github.com/amralieg/inspire/commit/8fb7cc721d4fefa895d2ac8c86d65f514c3bab43), [21aeac08](https://github.com/amralieg/inspire/commit/21aeac08a2ac3d5f10d2a1f00f870f2a20f119d9), [09c85d1a](https://github.com/amralieg/inspire/commit/09c85d1a0b070aafcfefc1ebb2580c81b5feee0f), [924ffb8b](https://github.com/amralieg/inspire/commit/924ffb8b0d54f7e2be41f6a6f0f5b025e5f6d538), [044dba7d](https://github.com/amralieg/inspire/commit/044dba7d735f80f3e1c43c21f16f7bb7007abef1), [5e53fd0c](https://github.com/amralieg/inspire/commit/5e53fd0caeb324bd12780b54f9bba82947595c82))
- What: a row opens a new `RecordPanel` with Mark done, Not an issue, Snooze and, when the page has a Genie space, Ask Genie to fix. The bulk bar acts on everything that matches the filters: Mark all done, Not an issue for all, Snooze all. Whether a page decides now comes from the layout's `informational` flag in `kinds.json` (Ask, Overview and the other information-only layouts carry it) together with the App's `decisions` option, which stays on by default. The App sends a `request_id` (32 hex characters) with each act and retries once with the same id on a network error. The server returns the saved result for a repeated id and writes nothing. It answers 409 when another person used that id or the act was later undone. "Not a real issue" reads "Not an issue" and "Mark it as fixed" reads "Mark done" everywhere. MODIFY grants go only to tables of deciding pages.
- Why: in v1.4.0 a page showed actions only when it had a records section and the decisions option was on, so deciding layouts without that section had none. A retried act could write the same decision twice. One interim commit retired the decisions option, and a later one restored it so a maker's choice holds. The record-actions merge also broke the guard that sends back a deciding layout that drops its decision list: it waited for a records section before checking for the records dataset, so it never fired.
- Impact: every deciding page acts on its records. An information-only page refuses acts (403, naming why) and shows no actions. A maker who turned decisions off keeps them off, and acts are safe to retry.

**P1.5-22 App navigation and Build page** ([2e1cd425](https://github.com/amralieg/inspire/commit/2e1cd42531b6acfe8da3c1a692a673a2bbac700c), [7487f740](https://github.com/amralieg/inspire/commit/7487f7401ea32371138f08934be1f39f6a99c915), [d7716cc9](https://github.com/amralieg/inspire/commit/d7716cc9b73c375fdc2a7a9c7174b59cdfe922d4), [2a4693aa](https://github.com/amralieg/inspire/commit/2a4693aaf9e9adefb0398c03f7363272419db05b), [f6a68eab](https://github.com/amralieg/inspire/commit/f6a68eab3b8c61316fb73c6b962a41d647bf1068), [65765103](https://github.com/amralieg/inspire/commit/65765103d0436bf6e8656bd9829cb9dc8cfa16b7))
- What: every page change pushes one hash entry (`#/home`, `#/start`, `#/launch`, `#/monitor/<sid>`, `#/review/<sid>`, `#/build/<sid>/<uc>`, `#/run/<id>`, `#/demo/<id>/<page>` and others), read back by one `hashLink` and one hashchange listener. A click on the open page adds no entry, and a typed address that names no page is put back. An address changed while Inspire is still loading opens the page it names, and the address is never rewritten while a page change is in progress. Home is the first tab; Start offers "I have data in Unity Catalog", "No data yet" (sample tables and a simulated run) and "See Demo". Each Start run row shows "N MVPs built, M more started" from the run's portfolio. Each built asset tile has a visible Open button that opens the asset in a new tab, the same size as the tile's other actions. The Build page caps at the window height and fills it only while build progress is open.
- Why: Back, Forward and reload lost the page. A link opened during load was replaced by the page being left. The landing page mixed setup with start choices. The Build page was pinned to the window height, which left a blank band under short content.
- Impact: deep links and browser history work, and run rows show their MVP counts.

**P1.5-23 KPI name check reads negations** ([f4f74103](https://github.com/amralieg/inspire/commit/f4f74103c0725c829ba6e9c482b7daf897c47f75), [3167546e](https://github.com/amralieg/inspire/commit/3167546ea16404bfa3b0c2e1df4dcc2b4020f8b0))
- What: the App's KPI name check reads negated sign words (non-positive, not negative) and treatment-arm phrases like the agent does. A column check on a KPI is met when the KPI computes from that column in its expression or dataset filters.
- Why: correct filters were called mismatches, and KPIs that used a column were said to miss it.
- Impact: fewer false page problems. Charts and tables still need the column shown.

### Vibes

**P1.5-24 The vibe judge fails safe** ([a9ee344d](https://github.com/amralieg/inspire/commit/a9ee344d84a0210ce013d0939a7ad5650188a1bc), [26772956](https://github.com/amralieg/inspire/commit/26772956fcd0a57f620974bdec6d6cca78a62772), [883e5300](https://github.com/amralieg/inspire/commit/883e530008ba647af349f0384029164a514886ef))
- What: a failed or unusable judge reply is asked once more without the cache; what still has no answer is "could not check", is never sent to Genie as a miss, and holds the version. The vibe split retries once, then falls back to one ask per sentence. Result, column filter and keep-the-rest checks report "could not check" when their read fails. Failed column reads are no longer cached as empty. The failure text goes through the shared redaction.
- Why: a failed judge call passed the ask as done (VLC-11).
- Impact: an ask is never marked done without evidence.

**P1.5-25 Asks for missing data are held before Genie, only when the model agrees** ([26772956](https://github.com/amralieg/inspire/commit/26772956fcd0a57f620974bdec6d6cca78a62772), [ba22a85b](https://github.com/amralieg/inspire/commit/ba22a85bbd893018ac4403e4c1d7ad1f60eb766c), [fb27bfcf](https://github.com/amralieg/inspire/commit/fb27bfcf049b0372a79485b0cd0eb15f964aa1cc))
- What: a deterministic pre-check finds groupings ("by X") and measures ("a chart of X") that no column name, description, use case text, sibling ask or result column holds. It accepts abbreviations, compound names and shared stems, and reads table descriptions through `DESCRIBE TABLE EXTENDED`. A "no column holds X" result no longer holds the ask by itself: the LLM pre-check sees the descriptions and is told data can sit under another name. The ask is held only when that check answers `no_data`. If the check fails twice, nothing is held and `[IMPLEMENT-VIBES-HOLD-SKIPPED FIRED]` is logged.
- Why: asks for data the tables lacked went to Genie and burned rounds, while a name-only match risked refusing data stored under another name (a column `rev` holding income).
- Impact: a held ask tells you to add a source table that holds the data or take the ask out.

**P1.5-26 Remove, add and keep-the-rest are checked on the built part** ([b7966888](https://github.com/amralieg/inspire/commit/b79668883267ff8e310b282df06c02c8ba2a3d4a), [2901910f](https://github.com/amralieg/inspire/commit/2901910f6d29da04bd15b3c24d07f49803fc2fcd), [bff58079](https://github.com/amralieg/inspire/commit/bff58079327b201e1801828aecdd2c6dd4cc0726), [d704a42e](https://github.com/amralieg/inspire/commit/d704a42ebab42cf1866fbbb0b872dc7da2aff60c))
- What: a remove ask is done only when the element is gone. A whole-part keep ask is settled from the untargeted diff: done when nothing other asks do not name changed, missing with the first change named. An add ask that names no element allows at most one new element of its kind per ask; any other new element leaves keep-the-rest missing and is dropped by the guard. The judge fallback settles only fully mapped citations.
- Why: an "add a chart" ask with an empty target skipped the keep-the-rest check, and the judge then marked "keep everything else" missing for a KPI another ask removed.
- Impact: a vibe with six mixed asks is split, routed and each reported on its own.

### Lakebase

**P1.5-27 Filter values from large Lakebase copies** ([5f95a5f0](https://github.com/amralieg/inspire/commit/5f95a5f0202ef5f109679cd4134934f62eae8b42))
- What: filter values are read by probing the index one value at a time, with a step cap that falls back to a full read; date bounds read the index ends. The build indexes every column a choice filter lists, retries a read that hit the limit once, and reports a still-slow filter as a build warning.
- Why: `SELECT DISTINCT` took 3.1 s on a 6.4M-row copy, over the App's 2.5 s read limit, so the strict check moved the whole App to Delta.
- Impact: the App stays on Lakebase.

**P1.5-28 Lakebase indexes and prefix reads** ([22f4c290](https://github.com/amralieg/inspire/commit/22f4c29038e09163527cc8906341eb207af19700), [4d20b250](https://github.com/amralieg/inspire/commit/4d20b250c658388f0398b72538ab864e170ded35))
- What: only bounded types and short text (max 256 bytes) get plain indexes; longer text gets a `left(col, 256)` expression index. Each `CREATE INDEX` runs on its own, stale `ix_` indexes are dropped, and what was indexed is read back from `pg_index`. Filters and sorts on such columns read through the prefix index; sorts are rewritten only under code-point collation.
- Why: indexes on long text failed or were skipped, and choice filters scanned the copy.
- Impact: faster filters; the build log names what was and was not indexed.

**P1.5-29 Page problems on Lakebase go back to the builder** ([89ab87fb](https://github.com/amralieg/inspire/commit/89ab87fbd3f94b89b6f6f5a47381885d1ec467d3))
- What: check problems are tagged failed (a read did not return) or design (what the page shows). The App falls back to Delta only on failed problems; design problems go back to the builder. A check that stops ends the Lakebase step with its own error.
- Why: a design problem made the App fall back to Delta, and a stopped check was reported as a Lakebase setup failure.
- Impact: Lakebase is kept unless it actually fails.

### Dashboards

**P1.5-30 Choice filters list values from the records** ([287c059a](https://github.com/amralieg/inspire/commit/287c059a0b79531ade613e95805036fdfe65b334), [0ae3c464](https://github.com/amralieg/inspire/commit/0ae3c464970b673a7d028a5d5484ace7dd889b9b))
- What: a choice filter that names the records dataset lists its values from it alone and still narrows every dataset it names. In dashboards, detail datasets get a query-based parameter wrapped in a shared `array_contains` condition. Page checks send back a filter that names a detail dataset but not the records, or a dataset nothing reads.
- Why: a filter listed values from the union of its datasets, so a 6.4M-row detail table beside a 30-row decision list offered values no record holds.
- Impact: filter values match what the page shows. Pinned queue dashboard hashes changed on purpose.

**P1.5-31 Numbers are grouped, not g-formatted** ([718536cc](https://github.com/amralieg/inspire/commit/718536cc3d9111f145538ce9689ec2765a48013d), [ccfede26](https://github.com/amralieg/inspire/commit/ccfede26dd4a649cc1af94f5ad1db28138085014))
- What: `fmt_num` writes whole numbers in full with thousands separators and decimals to 3 significant figures. The App shell's scenario log, plan decision notes ("Accepted the recommended ...", "Override to ... instead of ..."), explain cells and alert thresholds use one shared `shell_sql.shown_number` instead of Python's `:g` format. `_inspire_percent` no longer uses `:g`. The number gate flags a `g` format in a built cell, but not one parsed back to a number with `float()`.
- Why: Python's `:g` format writes 1,234,567 as `1.23457e+06` and cuts numbers to 6 significant digits, so large values on pages and in notes were rounded or shown in exponent form.
- Impact: readable numbers on pages, alerts and plans. The alert form keeps the exact value you typed.

### Strategy

**P1.5-32 Strategy framework** ([d154e485](https://github.com/amralieg/inspire/commit/d154e48518436e2b2b4c4ee6e899e540593f8075), [a1b379c6](https://github.com/amralieg/inspire/commit/a1b379c65eab97f0961e5081e3f8fb477f147359), [2bc082ac](https://github.com/amralieg/inspire/commit/2bc082ac04592aa555c84a7046c1fab8e65dabc0), [83161220](https://github.com/amralieg/inspire/commit/8316122051af1b195666496bb5fb705c5196281a), [f0a45e52](https://github.com/amralieg/inspire/commit/f0a45e524fc93de1e8d31922584edaf55a86bbab))
- What, in the App: the Strategy (optional) section on Launch now takes your own level names (up to 4, top to bottom), a Priority level picked from them, and a paste of a list or table (strategy entries, KPIs and sponsors) with a preview before it is applied. The App server validates the strategy before it starts a job and refuses a bad one with the problems listed.
- What, in the agent: the entries at the priority level become business priorities, and the `07_business_priorities` widget picks are kept after them. A `priority_level` that names none of the levels is ignored with a warning. A KPI the model names like one of your KPIs is linked to it by name. Every KPI is marked `strategy` or `proposed`, and the summary counts the proposed ones. The prompt says `sponsor_id` is always a roster id. After alignment, a roster sponsor who neither owns the aligned entry nor reports up to its owner is moved to the owner, and reporting loops are handled. A use case missing its entry's KPI gets that KPI from the entry or its nearest ancestor, as a customer KPI that is named but not computed. Only levels that hold entries get a column. Markdown, PDF and JSON carry one field per level, like Excel and CSV. The built-in strategy is not touched.
- Why: v1.4.0 already read a customer strategy, but the App named its levels Pillar, Objective, Initiative and Project whatever you called them. Your priorities replaced the widget's priorities entirely. A KPI matched one of yours only by its id. The sponsor could be null or a role you never listed, and Markdown, PDF and JSON had no per-level fields.
- Impact: Results shows your level names on each card and detail, marks each KPI as from your strategy or proposed, and filters by each level and by KPI, with your KPIs first. Use cases with no customer KPI are listed in `strategy_coverage.kpi_binding` and the log.

### Internationalization

**P1.5-33 Translations load from the installed assets** ([cb11ff5c](https://github.com/amralieg/inspire/commit/cb11ff5c06103819cde7a80f7c5d3c6db677ad48))
- What: `TranslationService.TRANSLATION_FALLBACKS` (22 languages, 649 KB of notebook JSON) moves byte for byte into `agent/app_shell/translations.json`, pinned in `INSPIRE_NOTEBOOK_ASSETS` with its sha256 and size, and read like `kinds.json`. A lazy mapping keeps every caller unchanged.
- Why: the notebook had reached 6,036,954 bytes, over the 6,000,000 byte import cap.
- Impact: the notebook was 5,369,255 bytes after the move (5,374,864 bytes at the current `dev` head) and imports again. Tests pin the pre-move content hash and cover bad and missing assets.

**P1.5-38 Right-to-left text and grouped counts** ([e1778eaf](https://github.com/amralieg/inspire/commit/e1778eafdd8e77393bd25caaed744ac289bfee19), [9fba9698](https://github.com/amralieg/inspire/commit/9fba96985b378f363067b65193411442a7afbd7c), merge [53b2fa8c](https://github.com/amralieg/inspire/commit/53b2fa8c8441086e0fdb608fe9ebe7f3dc3845f0))
- What: text blocks and text boxes on the review page and in the MVP App take their direction from their own text (`dir="auto"`, `unicode-bidi: plaintext`), inline values such as record names sit in `<bdi>`, and layout uses logical sides. Counts written into messages, page problems, App errors and agent replies go through `implement_number_text`, `inspire_plural`, `shown_number` and the JS plural helpers, so they group their thousands; ids, years, versions, run ids and setting values stay plain. The run outcome parser reads grouped and plain row counts. The merge also groups the shared-flag repair count and adds a gate test (`v218_number_grouping_test.py`) that fails on a message template that writes a bare count.
- Why: Arabic text in text boxes and cards read left to right, a record name inside an English sentence could flip the sentence order, review cards and the phone sidebar clipped, and many messages printed counts like 12000 next to grouped ones.
- Impact: Arabic reads correctly on the review page and in generated Apps, and counts read the same way everywhere. New UI tests cover right-to-left review and App pages.

### Installer and release

**P1.5-34 Genie Code verdict at install time** ([07d1806d](https://github.com/amralieg/inspire/commit/07d1806d50848e963372f5e65bc8ef5259a814b7))
- What: `inspire_setup.py` reads the Unity Gateway paths, the default Genie Code model, the check request and the admin fix from the bundled agent notebook, so the installer and the agent share one definition. It probes the Codex route with the default model and the Anthropic route with the newest Claude Sonnet or Opus model it lists, 10 seconds per call, as the installing person. It prints one line: builds work through a named model, Genie Code reaches no model (with what was tried and the admin fix), or not checked (busy or no answer, so the first build checks again).
- Why: a workspace without a Genie Code route was found only when the first build stopped.
- Impact: an admin sees the fix at install time. The check never blocks or fails the install.

**P1.5-35 Version and bundles** ([228f528c](https://github.com/amralieg/inspire/commit/228f528c3ac6b1921e535724cbaf99453530e8ce), [a13937c6](https://github.com/amralieg/inspire/commit/a13937c67b3b49f23df0981adecebc0cc636bbc6), [83404888](https://github.com/amralieg/inspire/commit/834048880834e1f51d4d11ff9fc2cc21a3b32d7a), [ccfede26](https://github.com/amralieg/inspire/commit/ccfede26dd4a649cc1af94f5ad1db28138085014))
- What: v1.5.0 in the notebook, the App, `databricks.yml`, the API spec and the guides. The App's version test reads the notebook's pin. The App shell is re-embedded with record actions and the Genie agent; its main bundle budget rises from 1,280,000 to 1,290,000 bytes, and the `app_shell` asset grows from 1,650,368 bytes in v1.4.0 to 1,687,720 bytes on `dev`. The notebook's app-shell module list now includes `shell_agent`. Before rc.1, regressions from the lane merges were fixed: the run-scope source kept a technique loader already set instead of rebinding it, the held-ask warning and three App errors now word their counts with the shared plural helper, and test fixtures follow the outcome contract (`as_of_date` and `run_id` in every outcome) and the masked LLM call.
- Rebuild commits: [965f0c1f](https://github.com/amralieg/inspire/commit/965f0c1f8b354dd7106bce79f7ae4a7b5387d209), [9df79683](https://github.com/amralieg/inspire/commit/9df79683ef713171b10d8a5142f01baf794ef26b), [01cb81a3](https://github.com/amralieg/inspire/commit/01cb81a3b7f7b1efb3b7e11bea7ab7a1d91c1c61), [b41b69e0](https://github.com/amralieg/inspire/commit/b41b69e00454c4007d856fbeae73c6fc32ff1a47), [d5be655d](https://github.com/amralieg/inspire/commit/d5be655de5c8b08d90f05ce773e68475936b65ff), [71401fa0](https://github.com/amralieg/inspire/commit/71401fa0ee00b63928446e9f74c2f54636cd5a82), [70ee4827](https://github.com/amralieg/inspire/commit/70ee4827a4092ff71a07a8f8e485c51f1544cdf5).

### Tests

**P1.5-36 UI harness and walks** ([d5b8a88d](https://github.com/amralieg/inspire/commit/d5b8a88d20ecf1f03170a4dec53cde0a1ec25978), [eebba7dd](https://github.com/amralieg/inspire/commit/eebba7dd1f799e6216bf32a56f9270510ddea5a5), [5ce4b8ee](https://github.com/amralieg/inspire/commit/5ce4b8eeea647dcd3ecd76bf2c07a5dec5cac58d), [d7716cc9](https://github.com/amralieg/inspire/commit/d7716cc9b73c375fdc2a7a9c7174b59cdfe922d4))
- What: the UI harness and the demo recorder drop a page's route handlers before they close it. The wizard walk to Vibes counts the steps on each click. The Build tile popup test serves the asset host locally. The header contrast test finds Start at its new 02 place. The Lakebase read-route sweeps skip the four agent routes, which call the model and Genie, not SQL.
- Why: a read still in flight when a page closed raised a stray error that hid the one that ended the walk. The step count was read once at load, so steps the wizard added later were never walked. The popup test reached the network.
- Impact: UI test failures point to the real cause.

**P1.5-37 New behavioural suites.** Every agent fix above ships with a fail-before, pass-after test. The counts are in the validation section.

## Known risks and regressions

| Risk | What changed | Mitigation |
|---|---|---|
| Page choice filters list fewer values | A choice filter that names the records dataset now lists values from the page's records only ([287c059a](https://github.com/amralieg/inspire/commit/287c059a0b79531ade613e95805036fdfe65b334)). Values that exist only in a detail table no longer appear. | Intended: those values matched no record. A filter on a column only a detail dataset has still lists from that dataset. Dashboards with pinned hashes were updated. |
| Redeploys keep old problems as a warning | Restyle and repoint redeploys compare against the problems a saved page already had and fail only on new ones ([22f4c290](https://github.com/amralieg/inspire/commit/22f4c29038e09163527cc8906341eb207af19700)). | New builds keep the full checks. The warning names every kept problem, so a full rebuild clears them. |
| Missing-data asks reach Genie more often | The vibe check holds an ask for missing data only when the LLM pre-check agrees; if that check fails twice nothing is held ([fb27bfcf](https://github.com/amralieg/inspire/commit/fb27bfcf049b0372a79485b0cd0eb15f964aa1cc)). | The post-build judge still checks what Genie made. The skip is logged as `[IMPLEMENT-VIBES-HOLD-SKIPPED FIRED]`. |
| Old installs miss translations | Translations now load from the installed assets ([cb11ff5c](https://github.com/amralieg/inspire/commit/cb11ff5c06103819cde7a80f7c5d3c6db677ad48)). | Re-run the installer. A missing or bad asset fails with a clear error (tested). |
| Standard Discovery drops more use cases | Both modes now measure a data minimum and run the value gate ([288977e3](https://github.com/amralieg/inspire/commit/288977e3701b20fa7111cd95be958ba19d8e0a48), [2976b8e1](https://github.com/amralieg/inspire/commit/2976b8e138825eb2dd027d29066221468bc6ee1a)). | Must-haves and the strongest use case of each named domain are kept and flagged. Each drop has a reason. |
| "Inspire builds the MVP" turned off without a route | No Genie Code route means that mode is off and submits return 409 ([07d1806d](https://github.com/amralieg/inspire/commit/07d1806d50848e963372f5e65bc8ef5259a814b7)). A check that cannot finish in 15 seconds does not block. | "I will build it myself" stays available, and the message names the models tried and the admin fix. |
| Build mode labels renamed | "Full MVP" and "Notebook only" read "Inspire builds the MVP" and "I will build it myself" ([d04a39c8](https://github.com/amralieg/inspire/commit/d04a39c8f979a661f720af8fcc74be8cdc455ee8)). | Labels only; saved builds and the API are unchanged. Guides and screenshots that use the old names need an update. |
| Fewer Process Mining and rebuilt-output use cases | New R14 grain and Q5 T3 checks ([8d09a0a9](https://github.com/amralieg/inspire/commit/8d09a0a9b19af71d6ab4197efd7dc627d23e76ff), [514fd159](https://github.com/amralieg/inspire/commit/514fd159ce183f8ad7704a08713f296ba74d828e)). | They stay below the bar, not removed. Forcing the technique or asking for it in generation instructions wins. |
| Lakebase sorts under language collations | Prefix sort rewrite runs only under code-point collation ([4d20b250](https://github.com/amralieg/inspire/commit/4d20b250c658388f0398b72538ab864e170ded35)). | Other collations keep the old sort, and the build log says so. |
| Several Lakebase and redeploy fixes not yet proven live | [22f4c290](https://github.com/amralieg/inspire/commit/22f4c29038e09163527cc8906341eb207af19700) says "not live-proven on a workspace". | Covered by the rc.4 live runs below. |

## Validation evidence

### Unit and behavioural suites (from commit messages)

| Commit | Suite | Before fix | After fix |
|---|---|---|---|
| [22f4c290](https://github.com/amralieg/inspire/commit/22f4c29038e09163527cc8906341eb207af19700) | `v218_review_fixes_test.py` (14) plus 73 related files | 13 of 14 fail | 14 pass; 3,322 passed |
| [ba22a85b](https://github.com/amralieg/inspire/commit/ba22a85bbd893018ac4403e4c1d7ad1f60eb766c) | `v218_vibe_corpus_test.py` (79) plus 94 vibe and metadata files | 17 of 79 fail | 3,450 passed, 2 skipped |
| [26772956](https://github.com/amralieg/inspire/commit/26772956fcd0a57f620974bdec6d6cca78a62772) | `v218_vibe_judge_test.py` (30) plus 66 vibe files and v168, v170, v200 | 15 of 30 fail | 2,525 passed, 2 skipped |
| [fb27bfcf](https://github.com/amralieg/inspire/commit/fb27bfcf049b0372a79485b0cd0eb15f964aa1cc) | `v218_vibe_corpus_test.py` (held only when the model agrees) | n/a | pass |
| [d704a42e](https://github.com/amralieg/inspire/commit/d704a42ebab42cf1866fbbb0b872dc7da2aff60c) | `v218_keep_rest_live_test.py` (56) | 21 fail on the prior commit, 41 on the one before | 56 pass |
| [bff58079](https://github.com/amralieg/inspire/commit/bff58079327b201e1801828aecdd2c6dd4cc0726) | `v218_keep_rest_live_test.py` (65) | 29 fail | 36 pass |
| [4817472a](https://github.com/amralieg/inspire/commit/4817472a9d69ed331c28de90d4546213b35c57eb) | `v218_count_grain_test.py` (55) | 37 fail (18 must-not-flag cases pass) | 55 pass |
| [bacd72fc](https://github.com/amralieg/inspire/commit/bacd72fc6c577f0d4f9933c7d1ffe090b9959540) | `v218_genie_dimension_test.py` (17) | 15 fail | 17 pass |
| [bbc4ac92](https://github.com/amralieg/inspire/commit/bbc4ac922110720b5196b82952445b780bce49d2) | `v218_kpi_genie_parity_test` (25) | n/a | pass |
| [718536cc](https://github.com/amralieg/inspire/commit/718536cc3d9111f145538ce9689ec2765a48013d) | `v218_billing_signal_test.py` (34) | n/a | pass |
| [f4ae11fb](https://github.com/amralieg/inspire/commit/f4ae11fb99481cd971a5b11d6ea806a106135372) | `v218_agent_single_scope_test` (8) | 4 fail | 8 pass |
| [514fd159](https://github.com/amralieg/inspire/commit/514fd159ce183f8ad7704a08713f296ba74d828e) | `v217_existing_output_test.py` (10) plus targeted | 9 fail | 10 pass; 1,243 targeted pass |
| [8d09a0a9](https://github.com/amralieg/inspire/commit/8d09a0a9b19af71d6ab4197efd7dc627d23e76ff) | `v217_process_mining_fit_test.py` (14) | n/a | pass |
| [f4f74103](https://github.com/amralieg/inspire/commit/f4f74103c0725c829ba6e9c482b7daf897c47f75) | App KPI parity fixture | n/a | +26 agent-computed cases |

### Release candidates

| Tag | Built from | App zip | Assets tar |
|---|---|---|---|
| v1.5.0-rc.1 | a13937c6 | 8,695,323 B | 413,890,560 B |
| v1.5.0-rc.2 | 152f2ed5 | 8,720,094 B | 413,900,800 B |
| v1.5.0-rc.3 | 87909ae1 | 8,741,316 B | 413,900,800 B |

20 commits landed on `dev` after rc.3 (vibes, Lakebase, dashboards, translations, right-to-left text). They ship in rc.4.

### TODO: rc.4 live runs (fill in before tagging)

> **TODO.** Fill every row from the rc.4 runs. Do not tag v1.5.0 while any row is empty or failing.

| # | Run | What to measure | Result | Pass/Fail |
|---|---|---|---|---|
| 1 | Fresh install through the installer | Every release file matches `manifest.json`; `/api/defaults` returns `envSkipsSetupWizard: true`; Genie Code verdict reported | TODO | TODO |
| 2 | Standard Discovery, sample data | Use case count; 0 hard-veto survivors; 0 aggregates in prompts; Phase L checks passed | TODO | TODO |
| 3 | AI Enhanced Discovery, same data | Use case count; data-minimum drops with reasons; Stage 2 audit ranges | TODO | TODO |
| 4 | Strategy pasted on Launch | Use cases bound to entries; sponsors on roster; `kpi_binding` list | TODO | TODO |
| 5 | Full MVP build | Build ends with a readable outcome; Genie route reused; Lakebase kept | TODO | TODO |
| 6 | Genie agent in the App | Page KPI, Genie and agent agree; `split_kpi` answer; confirmed record action; undo | TODO | TODO |
| 7 | Vibe with add, remove and keep-the-rest | Each ask reported; no untargeted change; missing-data ask held only when the pre-check agrees | TODO | TODO |
| 8 | Restyle redeploy of a saved page | Old problems kept as a warning; new problems fail | TODO | TODO |
| 9 | Large Lakebase copy | Filter values under the 2.5 s read limit; App stays on Lakebase | TODO | TODO |
| 10 | Non-English output language | Translations load from the installed assets | TODO | TODO |

## Metrics

| Metric | Before | After | Source |
|---|---|---|---|
| Agent notebook size | 6,036,954 B on `dev` before the move (v1.4.0: 5,821,932 B) | 5,369,255 B after the move, 5,374,864 B at the `dev` head (about 5.37 MB) | [cb11ff5c](https://github.com/amralieg/inspire/commit/cb11ff5c06103819cde7a80f7c5d3c6db677ad48) |
| Translations embedded in the notebook | 649 KB, 22 languages | 0 (in `translations.json`) | [cb11ff5c](https://github.com/amralieg/inspire/commit/cb11ff5c06103819cde7a80f7c5d3c6db677ad48) |
| Lakebase filter read on a 6.4M-row copy | 3.1 s (`SELECT DISTINCT`, over the 2.5 s limit) | index probe, under the limit | [5f95a5f0](https://github.com/amralieg/inspire/commit/5f95a5f0202ef5f109679cd4134934f62eae8b42) |
| Gate log on a metadata-only run | "dropped 49 of 49" while 49 were kept | "failed", matching the catalog | [0c70faef](https://github.com/amralieg/inspire/commit/0c70faefa573385f4ac0ed5ab58b6836648704b8) |
| Genie readiness note | said 0 rows found while the build counted 61 | reconciled with the latest count | [8f5a07ce](https://github.com/amralieg/inspire/commit/8f5a07cec4ecd2318517499f6642097192aa53b8) |
| App zip | 8,592,087 B (v1.4.0) | 8,741,316 B (rc.3) | releases |
| Assets tar | 413,870,080 B (v1.4.0) | 413,900,800 B (rc.3) | releases |
| Embedded App shell asset | 1,650,368 B (v1.4.0) | 1,687,720 B | notebook asset pins |
| App shell main bundle budget | 1,280,000 B | 1,290,000 B | [83404888](https://github.com/amralieg/inspire/commit/834048880834e1f51d4d11ff9fc2cc21a3b32d7a) |
| Default First run on a table of 1,000 records or fewer | everything | about 1,000 records, never everything | [d4bdae20](https://github.com/amralieg/inspire/commit/d4bdae20f5cf79ab8fe413b02b19602823979dd6) |
| App agent tools | 0 | 7 | [ac5c36dd](https://github.com/amralieg/inspire/commit/ac5c36dd274dbb64d3ca419613686bf74a94c12d) |
| New blocking and high rules | n/a | R61, R62, R252, R253, R254 | [288977e3](https://github.com/amralieg/inspire/commit/288977e3701b20fa7111cd95be958ba19d8e0a48) |
| Commits since v1.4.0 | n/a | 96 non-merge (353 files, +30,588 / -17,367 lines) | `git log` |

## Upgrade and migration notes

- **Re-run the installer.** Translations, sqlglot and the technique table now load from the installed assets. An install older than v1.5.0 does not have `translations.json`. Download `inspire_installer.py` from the latest release, import it into a workspace folder and run it.
- **Discovery Type values.** Saved `Standard` and `Deep` values map to Standard Discovery and AI Enhanced Discovery. New runs default to Standard Discovery. Standard Discovery now reads bounded aggregates (it never shows them to the AI), so the job needs read access to the source tables.
- **Run scope.** The Grouping setting is now Data groups, and Data groups and First run are two saved settings. v1.4.0 run scopes stay readable, and a saved First run of all is kept. A small table with no saved First run now runs first on about 1,000 records instead of everything. Custom SQL stays refused, as in v1.4.0.
- **Strategy (optional).** New Launch section. When used, Markdown, PDF and JSON outputs gain one field per strategy level (Excel and CSV already had them), and the JSON gains `strategy_coverage.kpi_binding`.
- **Genie Code route.** "Inspire builds the MVP" needs a Unity Gateway route that answers: a model on the Codex route, or a Claude model on the Anthropic route, that the run's identity may query. Without one, the App offers "I will build it myself" only and `POST` submits return 409. gpt-oss models are not used as a route.
- **App agent model.** The Genie agent uses a chat model from Unity Gateway or a ready chat serving endpoint. To pin the order, set the App's `agent.models` setting (up to 10 names). With no usable model, the panel answers through the Genie Agent only.
- **Record actions API.** `records/act` takes a `request_id`; a replayed id returns the saved result.
- **Generated Apps.** Rebuild or redeploy existing MVP Apps to get the Genie agent and record actions. Redeploys keep problems a saved page already had as a warning.
- **Dashboards.** Choice filters on records now list record values only; dashboards built before v1.5.0 change on rebuild.
- **Personal data.** Columns tagged `class.*` by Data Classification are never offered as the result key.

## Commits

All 96 non-merge commits, plus the one merge that carries its own change, are linked in the sections above. Full list: [v1.4.0...v1.5.0](https://github.com/amralieg/inspire/compare/v1.4.0...v1.5.0).

## Contributors

- @amralieg
- Co-authored with Isaac
