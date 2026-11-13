# v1.5.2-rc.9 (pre-release)

Source: `dev` at `15352cfd311117a280270ad0193268414226909c` (on `f3c5926f5`). Pre-release, not latest.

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
