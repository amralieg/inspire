# hw19r1 result (branch scratch/c98_hw19r1, continues hw19)
Build: dry-run release v1.6.2-rc.9-dry from febd13410, leak scan 0 hits. Installer run 730372307576891 on my-gcp targets App inspire-c98-wk288c106 (not yet verified RUNNING / hash).
REQ-423 PENDING walk (walk423.mjs exists); python req423_model_access_worlds_test.py passes locally (8 passed with c43_req536 file)
REQ-426 PENDING: sections/bidi tests need playwright (not runnable here), modes passes locally; GitHub CI for febd13410 still pending
REQ-485 PENDING walk (no walk script yet; fx87CardValueCta.ui.test.mjs)
REQ-536 PENDING walk; c43_req536_caps_test.py passes locally
REQ-537 PENDING walk (focusJourney surface)
Install verified: installer run 730372307576891 TERMINATED SUCCESS (my-gcp); databricks apps get inspire-c98-wk288c106 --profile my-gcp: app RUNNING, compute ACTIVE, deployment SUCCEEDED. Built asset hash (app/frontend/dist at febd13410): index-DCl4bUAC.js, index-BHxzpTyg.css. Served hash: probe run 341360000775095 (pending).
WAITING 341360000775095 my-gcp read probe.json in the run's results folder, compare served assets with index-DCl4bUAC.js, then write and submit row walks
