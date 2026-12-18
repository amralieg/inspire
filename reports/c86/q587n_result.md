# q587n result (REQ-587)

On dev: the wizard code (startWizard/ClassifyTreeStep, LinksStep, RunsPlanStep, DataStep, DiscoverKindStep, RunsPage) references REQ-587, and commits c24391c90, a25e3d0d9, ef8927134, 355141d37 and e1cef2022 are ancestors of origin/dev 22e2b692a. Missing: a live walk. The earlier q587 result (c246ed47d, not on dev) closed the row as a duplicate without one. q587a (4b8715de2) closed REQ-587a as superseded by REQ-648.

REQ-587 BLOCKED 1440x900 not walked and 1280x800 not walked: the row is an umbrella design text with no acceptance check of its own. Its live acceptance belongs to REQ-589 (ledger status BUILDING) and REQ-600 (ledger status BUILDING), neither DONE on dev 22e2b692a. A PASS here would be a walk of rows that other sessions are still building; I did not install a scratch App or take screenshots, so none is claimed.

No code change (no defect is named in the row), no test change. No App, job, alert, dashboard or Genie space created (D-33: nothing to delete).

BLOCKED REQ-587 is an umbrella with no walkable check and its children REQ-589 and REQ-600 are still BUILDING; coordinator decides: close it as a duplicate of them, or order the live walk after they reach DONE
