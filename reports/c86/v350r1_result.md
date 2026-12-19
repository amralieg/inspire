# v350 result: REQ-350 live walk
Build v1.6.2-rc.9 (dry-run, from origin/dev cbd61fded) uploaded to workspace folder c98v350 on my-gcp; scratch App inspire-c98-v350; catalog c98_data1410g.
Installer run 64599286549287 submitted 13:11Z.
Created (to delete per D-33): App inspire-c98-v350, schema in c98_data1410g, workspace folder c98v350, installer job runs.
Not worked on yet: the walk (walk350.mjs on the product App, then the generated-App nav check at 1440x900 and 1280x800).
Continuation v350r1: run 64599286549287 ended INTERNAL_ERROR:FAILED on my-gcp; root cause found.
REQ-350 BLOCKED install failed on every allowed profile: installer run 64599286549287 (my-gcp) task 239871792005057 error 'RuntimeError: Create failed: Failed to create app inspire-c98-v350. Workspace 8259555029405006 has reached the maximum limit of 100 apps.' (inspire_setup.py step_create_app_and_find_sp). Not a product failure. Resubmit on another profile not possible: my-aws has 100 apps listed (at limit), my-uae 99 (brief forbids it; no default storage root), my-adp forbidden. No App, schema or folder was created by this run (D-33: nothing to delete).
Not worked on: the walk (walk350.mjs, generated-App nav at 1440x900 and 1280x800). Not done by me: deleting other builders' scratch Apps (about 40 inspire-c98-* on my-aws, not mine, destructive).
Next step for the coordinator: free at least one App slot on my-gcp or my-aws (delete finished builders' inspire-c98-* Apps), then restart v350r1 from this file.
BLOCKED my-gcp, my-aws at 100-App workspace limit (my-uae 99, my-adp off limits); installer cannot create inspire-c98-v350
