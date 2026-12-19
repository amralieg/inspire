# q595dr3 result (continues q595dr2) (REQ-595d)

REQ-595d FIXED f039e503e (origin/dev, no code change needed) already on dev: c66ba0250 (one Report issue dialog, copies on open, Copy + Open GitHub) and 556ba1f13 (control in app/frontend/src/components/useBuildDiagnostics.jsx: one data-diagnostics-report button, dialog data-diagnostics-dialog with Copy and Open GitHub, text shown = text copied); bf2622d3d synced the tests (access, selfService, req520_p3). Closing grep: grep -rIn "Copy diagnostics\|copyDiagnostics" app/frontend/src app/backend returns no hit. Live walk pending.


Installer run 473342918748685 on my-gcp: SUCCESS. App inspire-c98-q595d RUNNING. Report issue needs a built use case; the fresh App has none, so a probe walk (probe595d.mjs) is being submitted on my-gcp to find one.

WORKING probe walk submitted on my-gcp to find a built use case for the REQ-595d walk, ETA 20 min
