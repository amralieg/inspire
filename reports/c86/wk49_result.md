# wk49 result (REQ-250, REQ-251, REQ-321, REQ-326, REQ-338)
Build: dry-run v1.6.2-rc.9 of dev f8b593a78 (branch scratch/c98_wk49), leak scan 0 hits, nothing published. Installer submitted onto existing App inspire-c98-c104w58 on my-gcp (catalog amrali_wwi), run 1089151052444530, 20:24Z.
Plan after install: confirm App RUNNING, served asset hash = built hash; walk surfaces at 1440x900 and 1280x800; REQ-321/338 (suite rows) and REQ-326 (build retry) expected NOT-WALKABLE with test evidence, REQ-250/251 need a generated App (MVP flow).
Local notes: scratch work in ~/c98w/wk49 (it/venv has databricks-sdk; settings ~/rcset_wk49.json); no App/job created by this session.
WAITING 1089151052444530 my-gcp when the installer run ends: databricks apps get inspire-c98-c104w58 (RUNNING), record served asset hash vs it/work/v1.6.2-rc.9-dry/manifest.json, then walk the five rows
