c104w89 (REQ-230, REQ-232, REQ-238). Base origin/dev aa1381c5c. Code check: all three rows are already implemented on dev; earlier builders q230n/q232n/q238n changed no code (result files only, DONE 0a6efc29f, f90628d9d, 665099014), so none is redone.
REQ-230 WAITING code on dev: implement_plain_change_text (app/agent/agent/inspire_lib.py) keeps catalog.schema.table exact (D-NAMES); live proof pending install
REQ-232 WAITING code on dev: 935f434c7 (Settings write as the App) and 68f3b044d (grant-SQL guards); live proof pending install
REQ-238 WAITING code on dev: implement_use_case_root / implement_use_case_table treat __candidate and __v<N> as the use case; live proof pending install
Fixture: schema c98_c104w89_src in the existing catalog (customers, orders, products, events; 50-200 rows, column comments). Scratch App inspire-c98-c104w89 (dry-run build v1.6.2-rc.89 of aa1381c5c) being built on my-gcp.
Lines added/removed: src 0/0, tests 0/0.
Continuation c104w89r1: previous build failed at the release step (tag v1.6.2-rc.89 is not single-digit); assets build was fine and is reused. Rebuilding dry-run as v1.6.2-rc.7 from this branch head, then install on my-gcp.
WAITING local-release-v1.6.2-rc.7 my-gcp when /home/amr.ali/c98w/c104w89r1/it/done.txt reads FINISHED 0 (detached run.sh does release then drive_install on inspire-c98-c104w89; on RELEASE_FAIL read it/release.log), then create fixture schema c98_c104w89_src in amrali_wwi (it/fx2.py of c104w89), walk REQ-230/232/238 at 1440x900 and 1280x800, start Discover, D-33 cleanup
