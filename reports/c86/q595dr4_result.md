# q595dr4 result (continues q595dr3) (REQ-595d)

REQ-595d FIXED f039e503e (origin/dev, no code change needed) already on dev: c66ba0250 (one Report issue dialog, copies on open, Copy + Open GitHub) and 556ba1f13 (control in app/frontend/src/components/useBuildDiagnostics.jsx: one data-diagnostics-report button, dialog data-diagnostics-dialog with Copy and Open GitHub, text shown = text copied); bf2622d3d synced the tests (access, selfService, req520_p3). Closing grep: grep -rIn "Copy diagnostics\|copyDiagnostics" app/frontend/src app/backend returns no hit. Live walk pending.


Installer run 473342918748685 on my-gcp: SUCCESS. App inspire-c98-q595d RUNNING. Report issue needs a built use case; the fresh App has none, so a probe walk (probe595d.mjs) is being submitted on my-gcp to find one.


REQ-595d NOT-WALKABLE: probe run 32763015348327 (my-gcp, SUCCESS) on the fresh App showed only the landing page (links=[], no session or built use case), so Report issue (rendered only on a built use case) cannot be reached in the UI. Proof is the passing tests on dev bf2622d3d (access, selfService, req520_p3), fix on dev via c66ba0250 and 556ba1f13. No code change on this branch.
D-33 cleanup: App inspire-c98-q595d deleted on my-gcp (delete accepted, state DELETING). No jobs, alerts, dashboards or Genie spaces created.

DONE bcd191c99
