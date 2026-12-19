# wkA5: REQ-594f REQ-594g REQ-594i live walks
Walked dev: 3579058456cf9da3429b21f8de8e0ba766c1d7fc (origin/dev at start).
Prior attempts (read, not repeated): origin/scratch/c98_c104w98r4 reports PASS on older dev aa1381c5c (my-gcp); this brief asks for a fresh walk on current dev, so those do not count here.
Build: dry-run release v1.6.2-rc.9 of origin/dev 3579058456 (leak scan 0 hits), wheels via pypi-proxy, assembled with rc_release.py --dry-run; nothing published.
Install: scratch App inspire-c98-wka5 on my-aws, install schema amr_ali_cat.c98_wkA5_inst, installer run 838688984383731.
REQ-594f NOT WALKED (no PASS claimed)
REQ-594g NOT WALKED (no PASS claimed)
REQ-594i NOT WALKED (no PASS claimed)
D-33 cleanup pending: App inspire-c98-wka5, schema amr_ali_cat.c98_wkA5_inst, any fixture schema c98_wkA5_src.
WAITING 838688984383731 my-aws when SUCCESS: databricks apps get inspire-c98-wka5 shows RUNNING, prove /api/defaults envSkipsSetupWizard=true, create fixture schema and run journey.mjs --phase start, then walk594.mjs on the finished session
