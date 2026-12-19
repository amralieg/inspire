REQ-0846 BLOCKED not walked: target App missing (see last line)
REQ-0847 BLOCKED not walked: target App missing
REQ-230 BLOCKED not walked: target App missing
REQ-471 BLOCKED not walked: target App missing
REQ-483 BLOCKED not walked: target App missing
Evidence: branch scratch/c98_hw00 cut from origin/dev at febd13410 (has the REQ-1481..1485 fixes). Profile my-gcp works (databricks auth describe OK). `databricks apps get inspire-c98-g1124 --profile my-gcp` returns "App with name inspire-c98-g1124 does not exist or is deleted."; `databricks apps list --profile my-gcp` (100 Apps) has no g1124 or g11xx name. The installer can only update an existing App, and the brief's HARD STOPS forbid creating or deleting an App (workspace at 100/100) and installing onto another session's App is not authorised. Nothing was built, installed or created; no App, job or catalog to clean up.
BLOCKED App inspire-c98-g1124 does not exist on my-gcp and Apps may not be created; coordinator must name an existing App to update (or free a slot and approve creation)
