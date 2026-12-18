REQ-424 origin/dev already holds the fix (512886a47 App self-check + installer reads modelAccess; fb12e4f50); no new code. Dev head 92c9a45ed installed as scratch App inspire-c98-q424 on my-uae (dry-run v1.6.2-rc.9); live walk at 1440x900 and 1280x800 pending install.
Created and to delete before DONE (D-33): App inspire-c98-q424, schema in catalog inspire_walk_uae2, workspace folder /Users/<me>/c98q424.
REQ-424 rerun: run 704626871521565 FAILED with InspireTrustError (release setting ...-rc.9-dry is not the installer's pinned release ...-rc.9). Root cause: builder-setup error, the driver was given the tag with the -dry suffix; not a product bug and not infrastructure. Rebuilt the dry-run release under the plain tag v1.6.2-rc.9 (dev head 92c9a45ed plus q424s result) and resubmitted on my-uae.
Created and to delete before DONE (D-33): App inspire-c98-q424, schema in catalog inspire_walk_uae2, workspace folder /Users/<me>/c98q424.
REQ-424 install: run 448823261137691 my-uae SUCCESS (dev head 92c9a45ed dry-run v1.6.2-rc.9, App inspire-c98-q424 RUNNING, deployment 01f1faf32df3103d87bc3a94096d7cd6).
REQ-424_desktop PASS 1440x900, walk run 536117892120 my-uae, opened /#/home, clicked Get Started, GET /api/defaults 200 with modelAccess {state checked, blocked false, callable databricks-claude-opus-5-5, steps []} (App live model call as its own SP, D-UGW-4A), 0 console errors, 0 page errors, no 4xx/5xx; shot reports/c86/q424sr2_shots/REQ-424_desktop.png
REQ-424_laptop PASS 1280x800, same run and checks; shot reports/c86/q424sr2_shots/REQ-424_laptop.png
Not checked: served asset hash vs build (walk reads no hash); the red-install path (no callable model) was not exercised live, it is covered by the unit tests on dev. First submit (run 692307103283173) failed on a wrong script path in my submit, resubmitted.
Walker added: app/scripts/live_walk/walk424.mjs.
Deleted (D-33): App inspire-c98-q424, workspace folder /Users/<me>/c98q424. Schema: none created by this install that I could identify; catalog schemas _inspire and _inspire_walk_uae2 pre-date it (13 Dec) and are shared, so not dropped.
DONE cf6dc0817
