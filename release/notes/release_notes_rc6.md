# v1.5.2-rc.6 (pre-release)

Source: `dev` at `f75e7f1fa92ca8531382f52d3057caabc3d9a601` (squash of the rc.6 batch onto `16e0d165e`). Pre-release, not latest.

## What changed since v1.5.2-rc.5

**Fixes**
- Guided tour: the Settings step is within the length limit, so a built MVP App no longer falls back to the template tour steps (fixes the rc.5 known issue). Tour has 16 steps.
- Excel: every declared level gets a column.
- Money labels: a converted money rule labels every money figure (KPI, chart axis, money table column) with the reporting currency.
- Copy: "Copy it now" on built-in sample sources, shared with the samples offer in the wizard.
- Source tables: the folded block opens with the Recommended audit.

**Release tooling**
- Each installer installs its own release tag. The installer no longer follows `releases/latest`, and the release check confirms the stamped tag.

## Known limits
- REQ-097 is closed by decision: the documents buttons stay live, and the server gives the reason on click.
- REQ-102 is not in this pre-release.
