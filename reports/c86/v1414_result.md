# v1414 result (REQ-1414)
Base: origin/dev 56d14ea0e. Release v1.6.2-rc.4 built as a dry run (leak scan 0 hits), uploaded to the my-gcp workspace folder c98v1414/v1.6.2-rc.4 (checked by sha256). Installer run 1030158657859186 on my-gcp ended INTERNAL_ERROR FAILED at step_create_app_and_find_sp: "Create failed: Failed to create app inspire-c98-v1414. Workspace 8259555029405006 has reached the maximum limit of 100 apps."
my-aws also holds 100 apps (databricks apps list, count 100), so the fallback cannot create an App either. my-uae and my-adp are barred by the brief.
Not done: no walk, no screenshots, no console/asset-hash check (no App exists). The Copy-button clipboard text and scrollable statement box (RequestAccessBar.jsx CopyBlock) are unverified.
Cleared by me: nothing needed. Left for the retry (all mine): workspace folder c98v1414 and schema amrali_wwi.c98_v1414_inst on my-gcp; no App, job or dashboard created.
Skipped (destructive, apps belong to other sessions): deleting any of the 100 existing Apps to free a slot. A slot needs one finished scratch App deleted by its owning session or by Amr.
REQ-1414 BLOCKED no App slot: my-gcp and my-aws both at the 100-App limit; install run 1030158657859186
BLOCKED my-gcp and my-aws are both at the 100-App limit (Failed to create app inspire-c98-v1414: maximum limit of 100 apps); free one finished scratch App, then rerun drive_install.py v1.6.2-rc.4 from ~/c98w/v1414 (release already staged)
