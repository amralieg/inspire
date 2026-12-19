# wk47 result (REQ-118, REQ-133, REQ-152, REQ-179, REQ-197)
Build: dry-run v1.6.2-rc.6 from dev f8b593a7869c51bdd8eed67b8f7634e6e746d916 (includes febd13410), staged in ~/c98w/wk47/work/v1.6.2-rc.6/release on Arclet inspire-w12 (not persisted); settings ~/rcset_wk47.json (profile my-gcp, App inspire-c98-c104w20r2, catalog amrali_wwi, folder c98wk47).
Build recipe that worked: build_via_proxy.py -> it/out; tar -xf out/inspire-assets.tar -C it/assets; rc_release.py v1.6.2-rc.6 . . --assets it/assets --dry-run (from repo root; tag must be single digits); cp -r work/v1.6.2-rc.6-dry work/v1.6.2-rc.6; drive_install.py repo v1.6.2-rc.6 inspire-c98-c104w20r2.
Installer job: run 581009997881744 on my-gcp, submitted 20:24Z.
Next: confirm run SUCCESS, databricks apps get inspire-c98-c104w20r2 RUNNING, record served asset hash vs built hash, then Discover on fixture tables (journey.mjs --phase start), MVP build, walk 5 rows at both viewports.
REQ-118 NOT-STARTED
REQ-133 NOT-STARTED
REQ-152 NOT-STARTED
REQ-179 NOT-STARTED
REQ-197 NOT-STARTED
WAITING 581009997881744 my-gcp confirm installer SUCCESS and App RUNNING, record served hash, then submit Discover start walk on the fixture tables
