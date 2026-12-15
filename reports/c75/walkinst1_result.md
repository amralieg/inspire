# walkinst1 result (REQ-037, REQ-039 installer live check, profile my-gcp, dev 216e52f09)
Rows not walked yet; nothing is DONE. State at write time:
- Release built locally from origin/dev 216e52f09 (tag v1.6.2 files: app zip, assets tar rebuilt through the internal PyPI proxy, manifest, installer), imported into a workspace folder with inspire_installer_test.json (local_files=1, app inspire-c79-walkinst1, warehouse serverless starter, catalog scratch).
- Scratch catalog the App must not read: c79_noread.src.items (no grant to anyone but the owner; installer data-catalog widget limited to the one Inspire catalog via base_parameters).
- Installer run 141303862530271 (serverless notebook job, my-gcp): created the App and its service principal 46a4cc6d-9b9b-483c-a46a-dc5e40aace5c; still RUNNING after 6 min (the earlier install of this kind waited 5 min on App compute STARTING and failed; if so, rerun the same job spec, second run succeeds).
- Local job spec: /home/amr.ali/c79/walkinst1/inst.json; sql helper sql.sh (my-gcp warehouse).

REQ-039 R39 BLOCKED-PENDING installer run 141303862530271: then SHOW GRANTS ON CATALOG amrali_cat_02 for the new service principal and read the installer output (Permission Required lines).
REQ-037 R37 BLOCKED-PENDING the same run: then submit_walk.py journey.mjs --phase start --tables c79_noread.src.items at 1440x900 and 1280x800 against the App URL, expect the access refusal before Start.

WAITING 141303862530271 when SUCCESS: check grants (REQ-039) and run the REQ-037 wizard walk; when FAILED with App compute STARTING: rerun inst.json
