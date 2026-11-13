---
name: cancel-jobs-authorized
description: Amr authorized cancelling any blocking Databricks job on the Inspire test workspace to get work done
metadata:
  node_type: memory
  type: feedback
  originSessionId: 0dd0d424-90f2-4aa8-9732-f2c1cdefcdf5
  modified: 2026-11-12T18:32:03.066Z
---

Amr, 2026-11-12 18:31: "you can cancel anything you want you have full control to get me things done".

**Why:** on 2026-11-12, the rc.9 install sat behind App-SP test jobs (a 73-min MVP build and an 18-min grouping validation). A cancel was refused because the prompt carried no explicit approval, and Amr had to wait to see his feature.

**How to apply:** when an Inspire test job on my-uae (App SP or walk runs) blocks an install or a demo step, cancel it by run id, then log it in the ledger and the walk notes. Stay within the standing guardrails: never touch the App inspire-kinds or another user's jobs, and never kill local processes by pattern. Related: [[installer-pins-own-release]].
