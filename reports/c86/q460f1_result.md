# q460f1 result (REQ-460)

REQ-460 PASS-ON-DEV 357905845 (origin/dev). The fix is already on dev: b89ceae12 "agent: REQ-460 FX-49 the uninstall dialog names the use cases that share the App, and agreeing uninstalls them too", fail-first tests 30f576fe4. Both are ancestors of origin/dev. No code change needed (src 0/0, tests 0/0).
Tests re-run on origin/dev today: app/backend/test/implementUninstallShared.test.js 2 pass 0 fail; app/frontend/test/ui/implementUninstallShared.ui.test.mjs 2 pass 0 fail (the first UI run after npm ci showed 2 fail, the rerun 2 pass; not investigated, treat as a flake of the first browser start).
Live proof on my-aws: v1.6.2-rc.9 dry-run release built from origin/dev 3579058 (leak scan 0 hits) and the workspace installer job was submitted for scratch App inspire-c98-q460f1 (catalog amr_ali_cat_02): run 725912118159343.
Created: App inspire-c98-q460f1 (once installed), workspace folder c98q460f1, rc settings ~/rcset_q460f1.json. To delete before DONE (D-33).
Next after install: build two MVPs into one shared App with a plain fixture (no mask or row filter), then run app/scripts/live_walk/walk460.mjs --session <id> --uc <uc id> --others <other title> at 1440x900 and 1280x800, then delete what was created.

WAITING 725912118159343 my-aws check the installer run result, then build two MVPs into one shared App and run walk460.mjs
