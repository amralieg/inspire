# v1.5.2-rc.5 (pre-release)

Source: `dev` at `16e0d165e95c71821ccdd0442ec610b17c98ac4e` (squash of the rc.5 batch onto `ddb1691bf`). Pre-release, not latest.

## What changed since v1.5.2-rc.4

**Build and implement**
- Build next and Build custom for use cases that share data.
- A use case with no main table sends no grouping profile request, and the reason shows.
- Data fold: the Recommended audit opens the folded Source tables line.
- Scenarios: the per-block fold rule, and Next, Back, Change and the step list no longer save a draft.
- Access: footer and Copy it now (REQ-038).
- Page storage step lists; Measure money section; Edit, roles, footer and table picker.
- Build progress panel docked under the App header.
- Measure impact is the last money part.

**Money and signal**
- REQ-089: money at stake on the Measure page.
- Signal: technique minimum rows apply to the Genie run and deep verdict (REQ-029).

**Shell**
- Feedback and Reported issues moved into Settings (REQ-110).
- Header title centred between the brand and Ask Genie (REQ-111).

**Catalog and documents**
- Session DDL catalog columns; atomic writer sweep.
- Documents block and catalog write.

**Accessibility**
- Focus rings, RTL insets, and the bidi review gate.

**Release tooling**
- The install takes a before-snapshot and refuses to install when it fails.

## Known limits
- In a built MVP App, the guided tour can fall back to its template steps, because one tour step (Settings) is longer than the 220-character limit. The fix is in rc.6.
- REQ-076, REQ-097, REQ-102 and REQ-103 are in rc.6.
