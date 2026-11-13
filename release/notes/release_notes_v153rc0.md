# v1.5.3-rc.0 (pre-release)

This is the first 1.5.3 build: rc.9 plus the rc.10 contents. Source: `dev` at the candidate SHA (filled in at publish). Pre-release, not latest.

## What changed since v1.5.2-rc.6

**Data Filters (REQ-119)**
- One Data Filters section in Advanced Settings.
- Picked schemas and catalogs list their tables lazily.
- The label is asked once, then the deterministic rewrite runs.

**Use case label in names**
- The use case label appears in the names of the generated objects (REQ-021).

**Implement sizing**
- Implement sizing reads the Launch scope, so the first run uses the filters set at launch (REQ-100).

## Known limits
- Pre-existing on dev, not from this batch: some older check suites still report known failures.

## rc.8 addition
- The strategy PDF is generated in every run again (REQ-121).

## rc.8 additions
- Data Filters is a catalog > schema > table tree with a column grid: tick boxes, Select all and Unselect all, and Add row filter per column (REQ-122).
- The label goes into the use case's own name and keeps the person's exact spelling (REQ-119).
- A use case Discovered with Data Filters can now be built. The build used to refuse the filtered table (REQ-124).
- The "Data Filter Label" step shows in the run steps.

## rc.9 additions
- Data Filters Row Groups: Load groups shows the top 500 values with counts as tick boxes. Picked groups narrow the later groups and the build's grouping step (REQ-125).
- The Data Filters tree and grid split is resizable, 50/50 by default (REQ-126).
- The use case label is taken from Row Groups only (REQ-126).
- The label step shows in the run steps (REQ-126).

## rc.10 additions
- The installer asks for three settings: the warehouse, the Inspire catalog, and the catalogs to read (multi-select, all by default). The App is granted read access on install.
- Use case rename works in place.
- Long text is published correctly for MVP Apps.
- Excel and PDF are generated in every run by default.
- A KPI or chart whose query is too long is left out with a note, so the App still publishes.
- Genie answers in an MVP App stay inside the Data Filters scope: example questions, joins and snippets use the filtered data.
