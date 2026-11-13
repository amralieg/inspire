# v1.5.2-rc.8 (pre-release)

Source: `dev` at `f3c5926f58a32de5c9d9c87157f98a117f3f40a3` (on `c806de3af`). Pre-release, not latest.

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
