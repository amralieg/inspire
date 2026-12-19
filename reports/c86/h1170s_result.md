REQ-1170 DEV origin/dev 484920d7a already holds the fix (merge train D 3814bbfd0; walker B05 fix 02a90608f); live proof pending
Build: dry-run v1.6.2-rc.9 from origin/dev 484920d7a, leak scan 0 hits, nothing published. Install: scratch App inspire-c98-h1170s on my-gcp, catalog c98_wk8_inst (schema of own), installer run 267535530724440 submitted 11:59Z. Settings ~/rcset_h1170s.json, work ~/c98w/h1170s/it (venv there for drive_install.py).
Next: when the installer run is SUCCESS, confirm App RUNNING, walk mvp.mjs rows B01-B06 at 1440x900 and 1280x800 (per-layout MVP builds), then D-33 delete App inspire-c98-h1170s and its schema.
Known from q1170g7: B06 FAIL (built MVPs deliver no Dashboard or Alert), product finding, open.
WAITING 267535530724440 my-gcp check installer run result with databricks jobs get-run, then start the walk
