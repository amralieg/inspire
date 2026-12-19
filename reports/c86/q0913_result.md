REQ-0913 NOT-WALKABLE scratch/c98_q0913 7a5a087ae ledger row is an ops grant already DONE on origin/dev (7a5a087ae): "App SP already CAN_MANAGE on inspire-gen-c70-wh (03:36Z)"; no code to fix, no UI to walk; git log origin/dev --grep REQ-0913 has no commits (no earlier attempts).
REQ-0913 PASS read-only check on my-aws (2026-12-19): warehouse inspire-gen-c70-wh (id b00d5326d5075fa1) ACL = two service principals CAN_MANAGE, admins CAN_MANAGE, users CAN_USE, owner amr.ali. Not verified: which of the two SPs is the genapp App's SP (no App with c70 in its name exists on my-aws now).
Created nothing (no App, job, alert, dashboard or Genie space), so nothing to delete under D-33. No code, test or ledger change.
DONE 7a5a087ae
