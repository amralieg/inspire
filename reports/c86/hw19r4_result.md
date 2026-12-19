# hw19r4 result (branch scratch/c98_hw19r4, continues hw19r3)
Build: dry-run release v1.6.2-rc.9-dry from febd13410, leak scan 0 hits. Installer run 730372307576891 on my-gcp targets App inspire-c98-wk288c106 (not yet verified RUNNING / hash).
REQ-423 PENDING walk (walk423.mjs exists); python req423_model_access_worlds_test.py passes locally (8 passed with c43_req536 file)
REQ-426 PENDING: sections/bidi tests need playwright (not runnable here), modes passes locally; GitHub CI for febd13410 still pending
REQ-485 PENDING walk (no walk script yet; fx87CardValueCta.ui.test.mjs)
REQ-536 PENDING walk; c43_req536_caps_test.py passes locally
REQ-537 PENDING walk (focusJourney surface)
Install verified: installer run 730372307576891 TERMINATED SUCCESS (my-gcp); databricks apps get inspire-c98-wk288c106 --profile my-gcp: app RUNNING, compute ACTIVE, deployment SUCCEEDED. Built asset hash (app/frontend/dist at febd13410): index-DCl4bUAC.js, index-BHxzpTyg.css. Served hash: probe run 341360000775095 (pending).
Served hash verified: probe run 341360000775095 (my-gcp) lists index-DCl4bUAC.js, index-BHxzpTyg.css = built hash; App inspire-c98-wk288c106 RUNNING, agentVersion v1.6.2-rc.9, modelAccess state=checked blocked=false setup=gateway-only. (probe task itself went red on a 30 s /api/inspire/sessions timeout after probe.json was written; sessions 200 on the retry path.)
Local evidence (this Arclet, no playwright): focus.test.mjs + focusSpec.test.mjs 18 pass; focusJourney.test.mjs cannot load playwright here; c43_req536_caps_test.py 2 pass.
REQ-536 NOT-WALKABLE on the Inspire App: its surface (explanation headline <=12 words, Act now / Watch tiers) is generated MVP-app text; no new App may be created (100/100), so no fixed-build MVP App exists to walk. Proof: c43_req536_caps_test.py 2 passed at febd13410.
REQ-537 NOT-WALKABLE on the Inspire App: One-by-one Focus wizard lives in the generated MVP app shell (agent/app_shell/web/src/Focus.jsx); same reason. Proof: focus.test.mjs + focusSpec.test.mjs 18 passed; focusJourney.test.mjs needs playwright (GitHub CI).
REQ-423 PASS build febd13410 (v1.6.2-rc.9-dry) App https://inspire-c98-wk288c106-8259555029405006.gcp.databricksapps.com hash index-DCl4bUAC.js=index-DCl4bUAC.js viewports 1440x900,1280x800 shots reports/c86/shots/REQ-423_desktop.png,reports/c86/shots/REQ-423_laptop.png console=0 page=0 bad=0 run 913478457560255 (my-gcp), modelAccess state=checked blocked=false
REQ-485 walk run 791608463435677 (hw19r2n485, my-gcp) FAIL: no below-bar card in the first 8 runs, rows=0 on every run: walker read rows after a fixed 4 s; fixed walk485.mjs to wait for rows (60 s); resubmitting
REQ-426 PENDING: not walked in this session (sections/bidi tests need playwright; GitHub CI for the branch is the node-suite proof). NOT being worked on: REQ-426 walk.
WAITING 1002421531858069 my-gcp read walk.log in /Workspace/Users/amr.ali@databricks.com/walks/hw19r4_20261219T173123Z, write REQ-485 PASS/FAIL per viewport with shots, then walk REQ-426
