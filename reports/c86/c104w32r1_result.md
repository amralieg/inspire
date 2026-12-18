# c104w32r1 result (REQ-346, REQ-357, REQ-409, REQ-531, REQ-076) - continues c104w32
Carried over from c104w32: dry-run release v1.6.2-rc.8 of origin/dev d136a950c (leak scan 0 hits, nothing published); catalog c98_wk8_inst on my-gcp (existing, none created).
c104w32 installer run 1058870018747809 on my-gcp: INTERNAL_ERROR FAILED. Root cause (infrastructure): step_create_app_and_find_sp raised "App compute did not reach ACTIVE after 5 minutes (still STARTING)". The App compute was ACTIVE afterwards; not a product defect.
Resubmitted once on my-adp (same staged release, catalog amrali_semunity, existing, none created): scratch App inspire-c98-c104w32r1, workspace folder c98c104w32r1, installer run 462744272718814 submitted 20:38Z.
Created for D-33 cleanup: my-gcp App inspire-c98-c104w32 (+ its workspace folder c98c104w32, schemas in c98_wk8_inst); my-adp App inspire-c98-c104w32r1 (+ folder c98c104w32r1, schemas in amrali_semunity).
Rows not yet walked: REQ-346, REQ-357, REQ-409, REQ-531, REQ-076.
WAITING 462744272718814 my-adp when the installer run ends: confirm SUCCESS and the wizard is skipped, then walk the 5 rows at 1440x900 and 1280x800 on inspire-c98-c104w32r1, commit one line per REQ, D-33 cleanup of both Apps, DONE <sha>
