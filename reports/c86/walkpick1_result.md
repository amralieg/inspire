# walkpick1 (C87-W03-PICK, C93-W03-PICK-TIMEOUT, High), branch scratch/c97_walkpick1 from origin/dev bdf54958f
Fixes ef65ba69b / c30b49a0c: ef65ba69b is a docs-only commit; the code fix c30b49a0c (C87) and 3443b44a3 (C93 fail dump and named-cause error) are already on dev as d6558496c and 76ac6a9d3 (git log origin/dev -- walkpick.mjs). Nothing to cherry-pick.
Root cause (from walk445q, test-only): W03 timed out 20000 ms on a table checkbox that never renders when the walk SP or App SP cannot read the schema (fixture grant, not the App); tickTables now fails "table not pickable: <t> state=person|app".
Install: local release v1.6.2-rc.9 built from dev bdf54958f (not published), installer run 959531234249182 on my-uae, App inspire-c97-walkpick1.
Fixture: inspire_walk_uae2.c97_walkpick1 with 40 neutral tables (4 + 36 fixture_tNN), USE_SCHEMA+SELECT to walk SP 7332c15d and App SP 9ce8c23b, USE_CATALOG on inspire_walk_uae2 to App SP.
CREATED (D-33): App inspire-c97-walkpick1; schemas inspire_01.c97_walkpick1 (volume rel), inspire_walk_uae2.c97_walkpick1; workspace folder inspire-install-c97walkpick1; grant USE_CATALOG on inspire_walk_uae2 to App SP; runs 1007060212492826 (copy), 959531234249182 (install)
W03_data_desktop PASS 1440x900 on build v1.6.2-rc.9 (dev bdf54958f), App https://inspire-c97-walkpick1-3642885996758754.14.azure.databricksapps.com, walk run 708150391413219: Let me choose, expanded schema, ticked 40 tables (4 + 36 fixture), no timeout; J01..M01 all 12 rows PASS, 0 console errors, 0 4xx/5xx; shot W03_data_desktop_light.png; served asset index-TPI-6sWg.js is in the built App zip
W03_data_laptop PASS 1280x800: same flow, run 155351829927092, all 12 rows PASS, 0 errors; shot W03_data_laptop_light.png
Ran on my-uae BEFORE the coordinator's "no walks on my-uae" message arrived; nothing further runs there, no my-adp re-walk done (time budget).
D-33 CLEANUP verified absent on my-uae: App, both schemas, both workspace folders, Discover jobs 852955889452540 and 611672496978844 (runs cancelled), App SP catalog grants revoked (inspire_walk_uae2 and inspire_01). Volume rel went with its schema.
NOT WORKED ON: re-walk on my-adp; no code change (fixes already on dev).
DONE ead729409
