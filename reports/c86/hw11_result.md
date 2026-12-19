REQ-466 BLOCKED not walked: target App inspire-c98-v1394 does not exist on my-gcp
REQ-468 BLOCKED not walked: target App inspire-c98-v1394 does not exist on my-gcp
Evidence: `databricks apps get inspire-c98-v1394 --profile my-gcp` -> "Error: App with name inspire-c98-v1394 does not exist or is deleted." `databricks apps list --profile my-gcp` returns 100 Apps, none named v1394. Branch scratch/c98_hw11 is at origin/dev febd13410. Installing needs an existing App; creating one is a HARD STOP (workspace 100/100), my-adp and my-uae are barred, and installing onto another session's App is not authorized.
Needs from the coordinator: name an existing App on my-gcp or my-aws that this brief may update.
BLOCKED App inspire-c98-v1394 does not exist on my-gcp (apps get: "App with name inspire-c98-v1394 does not exist or is deleted"); cannot create an App per HARD STOPS
