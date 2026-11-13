# v1.5.2-rc.7 (pre-release)

Source: `dev` at `c806de3af3b1a88baf233757d44a5ebf9d81698a` (squash of the Data Filters batch onto `f75e7f1fa`). Pre-release, not latest.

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
