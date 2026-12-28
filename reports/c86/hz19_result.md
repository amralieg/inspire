# hz19 result (branch scratch/c98_hz19, base origin/dev 77dfb9587)

Rows REQ-439 REQ-440 REQ-442 REQ-441a REQ-443 REQ-637 REQ-638 REQ-640 REQ-644 REQ-646: not walked.

Cause: the target App named in step 1 does not exist. `databricks apps get inspire-c98-v199r2 --profile my-aws` returns:
`Error: App with name inspire-c98-v199r2 does not exist or is deleted.`
It is also absent from my-gcp and my-uae (searched App lists for v199). The brief forbids creating an App (all workspaces at 100/100, D-C109-1), and I have no App of my own or app_reuse entry. I did not install over another session's App.

Needed from the coordinator: the name of an existing, idle scratch App (profile my-aws or my-gcp) to install onto.

BLOCKED App inspire-c98-v199r2 does not exist on my-aws, my-gcp or my-uae; creating an App is forbidden and no existing App was assigned
