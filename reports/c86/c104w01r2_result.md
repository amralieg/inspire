# c104w01r2 result (continues c104w01r1) (build: dry-run v1.6.2-rc.9 of origin/dev d136a950c)
BUILD PASS dry-run release (leak scan 0 hits, 4 release files) built from origin/dev d136a950c on a worker; settings JSON and assets kept outside git
INSTALL RUNNING installer run 536343037193829 on my-gcp for scratch App inspire-c98-c104w01r1, catalog c98_wk8_inst (existing), workspace folder c98c104w01r1
FINDING catalog amrali_wwi on my-gcp holds only the Inspire metadata schema (_inspire: 17 tables); schemas default and q0874n_inst have 0 tables; so a Discover run on it has no business tables to pick. Existing data on my-gcp: c98_data1410g.fx (4 tables), c98_proofoutcome1.src (2 tables). Decision pending the wizard's own table list on the installed App.
INSTALL FAIL run 536343037193829 (my-gcp): infrastructure, installer step create_app_and_find_sp raised "App compute did not reach ACTIVE after 5 minutes (still STARTING)"; the App compute is ACTIVE now. Resubmitting the same install (same profile, since the data catalog lives there) from a rebuilt release of the same origin/dev d136a950c.
WAITING build-in-progress my-gcp rebuild release then drive_install
