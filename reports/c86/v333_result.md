# v333 result (REQ-333, branch scratch/c98_v333 from origin/dev 56d14ea0e)
Finding: the ledger row for REQ-333 is a python-suite row (no UI). The brief's gap (Copy button text and scrollable statement box) maps to CopyBlock in app/frontend/src/components/RequestAccessBar.jsx (data-access-request-copy); its <pre> has no max-height or overflow, so it is not scrollable yet. The walk will check this.
Build: dry-run release v1.6.2-rc.8-dry from 56d14ea0e (leak scan 0 hits, nothing published), assets rebuilt via the pypi proxy.
Install: installer run 771847665975461 on my-gcp into existing scratch App inspire-c98-q1107 (nothing created, nothing to delete).
WAITING 771847665975461 my-gcp when the installer run is SUCCESS: confirm the App is deployed, grant the walk identity, submit the REQ-333 walk (Copy clipboard text, statement box scroll) at 1440x900 and 1280x800
