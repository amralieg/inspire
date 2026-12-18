# wkc2 result
Setup: the Governor moved this task from my-adp to my-gcp at 02:04Z; nothing was created on my-adp (two finished assets-probe runs only). Release built from origin/dev ac83b936b (tag v1.6.2-rc.98, assets rebuilt through the package proxy), staged through a scratch volume, installer submitted as serverless run 1025133216023474 (scratch App inspire-c98-wkc2, install schema in an existing catalog). The App did not exist before, so no job of its service principal was running.
Created (D-33, delete before DONE): App inspire-c98-wkc2; schemas c98_wkc2_inst and c98_wkc2_stage (with volume stage) in an existing catalog; workspace folder inspire-install-c98-wkc2; walk folders; any dbx_inspire_ai_* job the walk creates.
SETUP PASS build ac83b936b App inspire-c98-wkc2 /#/home desktop 1440x900 + laptop 1280x800 shots SETUP_desktop, SETUP_laptop: /api/defaults 200 with envSkipsSetupWizard true and autoSetup true, landing page (not the wizard) shown, served asset index-BJZWoJS5.js is in the installed build, 0 console errors, 0 4xx/5xx (setup run 363218419317805)
DISCOVERY launched through the wizard on 3 neutral sample tables (customers, orders, parts) with generation instruction 'only customers and their orders; no parts or suppliers' typed in More settings, Goals: all 12 journey rows PASS (walk run 152511997606345), session 1797560675718173930, discovery run 55593205023347
REQ-448 BLOCKED not walked yet: waiting for discovery run 55593205023347 to produce use cases
REQ-454 BLOCKED not walked yet: waiting for discovery run 55593205023347 to produce use cases
REQ-472 BLOCKED not walked yet: waiting for discovery run 55593205023347 to produce use cases
REQ-480 BLOCKED not walked yet: waiting for discovery run 55593205023347 to produce use cases
REQ-768 BLOCKED not walked yet: waiting for discovery run 55593205023347 to produce use cases
REQ-067 BLOCKED not walked yet: waiting for discovery run 55593205023347 to produce use cases
REQ-613 BLOCKED not walked yet: waiting for discovery run 55593205023347 to produce use cases
WAITING 55593205023347 when the discovery run ends: run journey.mjs --phase review --session 1797560675718173930, walk the seven rows, then D-33 cleanup
