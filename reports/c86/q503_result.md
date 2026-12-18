REQ-503 FIXED-ALREADY-ON-DEV 92c9a45ed origin/dev already carries the Generate docs dialog (GenerateDocsDialog.jsx, docOptions/docStyles/xlsxDoc, 68 commits naming REQ-503, latest 9b89e9003 money localisation); no code change needed. Live proof pending.
Scratch release v1.6.2-rc.9 built from 92c9a45ed (dry run, leak scan 0 hits); installer job on my-aws for scratch App inspire-c98-q503: run 339416644325341.
Next: when install succeeds, run journey.mjs --phase start (Discover) to get a session with >= 2 use cases, then walk620.mjs (R01-R05, 1440x900 and 1280x800) via submit_walk.py; then delete App, jobs, schema (D-33).
WAITING 339416644325341 my-aws check install result, then submit Discover via journey.mjs q503 -- --phase start, then walk620.mjs on the session
