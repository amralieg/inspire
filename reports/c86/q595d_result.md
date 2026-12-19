# q595d result (REQ-595d)

REQ-595d FIXED f039e503e (origin/dev, no code change needed) already on dev: c66ba0250 (one Report issue dialog, copies on open, Copy + Open GitHub) and 556ba1f13 (control in app/frontend/src/components/useBuildDiagnostics.jsx: one data-diagnostics-report button, dialog data-diagnostics-dialog with Copy and Open GitHub, text shown = text copied); bf2622d3d synced the tests (access, selfService, req520_p3). Closing grep: grep -rIn "Copy diagnostics\|copyDiagnostics" app/frontend/src app/backend returns no hit. Live walk pending.

## Continuation state (for the fresh session)
- Build: dry-run release v1.6.2-rc.8 from origin/dev f039e503e, staged in ~/c98w/q595d/work/v1.6.2-rc.8 (may be lost on stop; rebuild per ~/inspire_kit/README.txt if absent), settings ~/rcset_q595d.json (my-gcp, catalog c98_wk8_inst, warehouse 2023d0a3a188bd24).
- Installer run 473342918748685 on my-gcp submitted 05:32Z for scratch App inspire-c98-q595d, workspace folder /Users/<me>/c98q595d/v1.6.2-rc.8.
- Next: when the run is SUCCESS, walk 1440x900 and 1280x800 on the App: open a failed build or the diagnostics area, click Report issue (data-diagnostics-report), confirm the dialog shows the text, Copy and Open GitHub, no Copy diagnostics control, 0 console errors, no 4xx/5xx, one screenshot per viewport; then D-33 delete App inspire-c98-q595d, the installer job, and folder c98q595d.
- Created so far (to delete under D-33): scratch App inspire-c98-q595d (after install), workspace folder c98q595d, installer job runs.

WAITING 473342918748685 my-gcp on SUCCESS, walk REQ-595d at 1440x900 and 1280x800 on inspire-c98-q595d, then D-33 cleanup
