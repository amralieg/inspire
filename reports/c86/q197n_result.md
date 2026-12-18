Already on dev: e80ada8d6 (rc.2) saves each live scope view definition (context["live_views"], inspire_lib.py create_scope_views call) and _implement_restore_live_views restores them and re-grants App readers when a build fails before publish. Missing: nothing in code; only a live walk, which the UI cannot force (a rebuild that fails before publish).
REQ-197 1440x900 NOT-WALKABLE no UI path forces a pre-publish rebuild failure; evidence instead: origin/dev 86ad7a2fa, rc2_fix_failed_rebuild_test.py + rc2_fix_candidate_leak_test.py 12 passed (python venv, pytest, repo root); prior independent result scratch/c98_q197 a9ed32f8a agrees
REQ-197 1280x800 NOT-WALKABLE same reason and evidence as 1440x900; no screenshot exists
No App, job, alert, dashboard or Genie space created, so nothing to delete (D-33). No code change.
DONE 5a6529852
