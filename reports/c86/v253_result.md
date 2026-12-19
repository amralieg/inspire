# v253 REQ-253 live walk
Build: dry-run v1.6.2-rc.7 of origin/dev 56d14ea0e (release dir /home/amr.ali/c98w/v253/work/v1.6.2-rc.7, rcset ~/rcset_v253a.json, venv ~/c98w/h587r4/it/venv).
my-gcp install run 792970369260955 FAILED: "Workspace 8259555029405006 has reached the maximum limit of 100 apps" (my-gcp is full). Fallback my-aws.
Walk script: app/scripts/live_walk/walk253.mjs (commit e2c3e42d3): ticks 8 fixture tables, scrolls the statement box, reads the clipboard after Copy.
Fixtures (D-33, delete at end): schema amr_ali_cat.v253fx (my-aws, tables t1-t8, no walk-SP owner yet), schema c98_proofoutcome1.v253fx (my-gcp, owned by walk SP); workspace folder c98v253 on my-gcp; App inspire-c98-v253 on my-aws.
Next: my-aws install (log it/install_aws.log), then grant App SP + walk SP on amr_ali_cat.v253fx, submit_walk.py walk253.mjs with --tables amr_ali_cat.v253fx.t1..t8 --revoke-app-sp <App SP> --warehouse 7c313dcbcd3119c1.
WAITING pending-aws-install my-aws read it/install_aws.log run id, then walk
