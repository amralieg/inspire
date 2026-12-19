# c104w93 result (REQ-586a, REQ-587a, REQ-593a)
Branch scratch/c98_c104w93 from origin/dev aa1381c5c. Lines added/removed: src 0/0, tests 0/0 (no code change needed, all three rows already on dev).
REQ-586a ON-DEV, no UI surface: thin notebooks + inspire_lib (4c02f88a1, 9280e4af5), one value spec schema (e8d6b5572), JS value runner (183a42139); prior result q586a (1f47cb151) tests pass. Live check pending on the installed build.
REQ-587a ON-DEV: Top 2 by value default restored (ce86d75af), plan_id restamp (a25e3d0d9, ef8927134). Live walk pending.
REQ-593a ON-DEV: unreadable table never tickable, Ask-for-SELECT (e21f599ea, 5c8261d21); earlier my-uae walk left PENDING (wkc4r2sr3sr3). Live walk pending.
Fixture: schema amrali_wwi.c98_c104w93_src on my-gcp with customers(120), products(50), orders(200), events(180), column comments. Wheels built via proxy; dry-run release v1.6.3-rc.3 assembling (settings ~/rcset_c104w93.json, work folder work/c104w93).
WAITING none-yet my-gcp continue: finish rc_release dry-run (--assets ../out), drive_install.py repo v1.6.3-rc.3 inspire-c98-c104w93, prove wizard skipped, start Discover on c98_c104w93_src, then walk rows; D-33 cleanup drops schema c98_c104w93_src and the App
