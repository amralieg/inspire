# walk800w3 result (REQ-800 W09 at 1280x800, vibe row)
Root cause of the earlier W09 FAIL: /api/run/check 403 "can't read 2 source tables": the check runs as the walking identity (walk SP), which had no USE CATALOG / USE SCHEMA / SELECT on the scratch source schema (grants had only been given to the App SP). Fixed by granting both on scratch, my-gcp.
W09_laptop PASS build v1.6.2-rc.9 (assets index-CJWa6a3o.js), App inspire-c75-walk800w (my-gcp), 1280x800, run 368424523368753, rows J01..W09_launch and M01_monitor all PASS, no console errors or 4xx/5xx, screenshots shots/<row>_laptop_light.png in walks/w09c_laptop_20261214T220340Z; Discover session 1797285933098780003.
VIBE_desktop PENDING (needs Discover finished, Build MVP)
VIBE_laptop PENDING
