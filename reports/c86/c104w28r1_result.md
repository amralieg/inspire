c104w28 result (REQ-1425, REQ-1431, REQ-1432, REQ-1437, REQ-1440)
Build v1.6.2-rc.9 dry-run of origin/dev d136a950c; install run 206325421245908 on my-adp, App inspire-c98-c104w28
Fixture schema vibe_scope_v514_live.c98_c104w28_fx (5 tables); walk identity and App SP granted (USE CATALOG, USE SCHEMA, SELECT, READ METADATA); install run 206325421245908 SUCCESS.
Walk runs on my-adp (App inspire-c98-c104w28): SETUP-SKIP 647130082840673, REQ-1425 1063473072968691, REQ-1437 43959194868909, REQ-1431 146782128986095, REQ-1432 935547815276017, REQ-1440 REQ-616 desktop 475246822932895 and laptop 294796624733670. Results folders under /Workspace/Users/amr.ali@databricks.com/c98c104w28/walks/.
D-33 to delete at the end: App inspire-c98-c104w28, schema vibe_scope_v514_live.c98_c104w28_fx, folder c98c104w28, walk jobs.
WAITING 647130082840673,1063473072968691,43959194868909,146782128986095,935547815276017,475246822932895,294796624733670 my-adp read each results.json and write one PASS/FAIL line per REQ (1440 also needs REQ-AUD-03), then D-33 cleanup and DONE
