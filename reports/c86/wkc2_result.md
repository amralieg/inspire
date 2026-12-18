# wkc2 result
Setup: the Governor moved this task from my-adp to my-gcp at 02:04Z; nothing was created on my-adp (two finished assets-probe runs only). Release built from origin/dev ac83b936b (tag v1.6.2-rc.98, assets rebuilt through the package proxy), staged through a scratch volume, installer submitted as serverless run 1025133216023474 (scratch App inspire-c98-wkc2, install schema in an existing catalog). The App did not exist before, so no job of its service principal was running.
Created (D-33, delete before DONE): App inspire-c98-wkc2; schemas c98_wkc2_inst and c98_wkc2_stage (with volume stage) in an existing catalog; workspace folder inspire-install-c98-wkc2; walk folders; any dbx_inspire_ai_* job the walk creates.
REQ-448 BLOCKED not walked yet: waiting for the install run
REQ-454 BLOCKED not walked yet: waiting for the install run
REQ-472 BLOCKED not walked yet: waiting for the install run
REQ-480 BLOCKED not walked yet: waiting for the install run
REQ-768 BLOCKED not walked yet: waiting for the install run
REQ-067 BLOCKED not walked yet: waiting for the install run
REQ-613 BLOCKED not walked yet: waiting for the install run
WAITING 1025133216023474 when TERMINATED SUCCESS: prove the setup wizard is skipped, then walk the seven rows on my-gcp
