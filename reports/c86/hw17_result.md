REQ-277 BLOCKED target App missing: `databricks apps get inspire-c98-wb75 --profile my-gcp` -> "Error: App with name inspire-c98-wb75 does not exist or is deleted." dev tip febd13410, nothing walked
REQ-288 BLOCKED same cause
REQ-317 BLOCKED same cause
REQ-327 BLOCKED same cause
REQ-328 BLOCKED same cause
Checked: `databricks apps list --profile my-gcp` returns 100 Apps, none named inspire-c98-wb75 (nearest: inspire-c98-wb72r3). Creating an App is a hard stop (workspace at 100/100), and installing onto another builder's App is not authorised by the brief. Nothing installed, nothing created, so nothing to clean up (D-33).
BLOCKED App inspire-c98-wb75 does not exist on my-gcp; coordinator to name an existing App I may update (or confirm which one)
