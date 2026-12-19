# hz11 REQ-1156 REQ-1157 REQ-1170 REQ-1175 REQ-1197
Build: dry-run v1.6.2-rc.9 from origin/dev 77dfb9587 (contains febd13410 REQ-1481..1485 and ab99ebbc1 REQ-1419), assembled with rc_release.py --dry-run, nothing published.
D-hz11-1: the App named in the brief, inspire-c98-kreq288r1, does not exist on my-aws, my-gcp or my-adp (databricks apps get: "does not exist or is deleted"; only inspire-c98-kreq288r2 exists, on my-uae, which is barred). Creating an App is barred, so the build is installed onto the existing my-aws scratch App inspire-c98-q1157 (last updated 2026-12-19T04:32Z, 14 h idle, no live builder named it in a rcset file). Revert: none needed, the installer updates in place.
Installer run 233441738292510 on my-aws submitted 18:25Z.
REQ-1175 NOT-WALKABLE Governor 06 session-fill directive (close walk634l, fill to 14, post session ids), not product behaviour; scratch/c98_g1175 result DONE cbd61fded records it as DUPLICATE, its W03 deliverable is REQ-1182. No UI surface exists.
REQ-1156 NOT-WALKABLE walk-scheduling note from walkmvp3b ("grant the new App SP read, walk REQ-040/041/042/051/052/061/067"); scratch/c98_g1156 (DONE ee00197f1) and scratch/c98_h1156 (DONE 8e72f2728) record it as DUPLICATE of the per-row walks of those seven REQ ids, which are out of scope here. No separate surface.
REQ-1170 PENDING installer run, then Discover + MVP build walk B04-B06 at both viewports
REQ-1157 PENDING same
REQ-1197 PENDING same (REQ-004 Measure editor, REQ-022 MVP scope)
WAITING 233441738292510 my-aws when the installer run is SUCCESS: databricks apps get inspire-c98-q1157 (RUNNING), compare served asset hash with the build's, confirm no job of the App SP is running, then walk
