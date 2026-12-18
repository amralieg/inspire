# q585 REQ-585 (Medium feature)
Step 1: origin/dev 4b8715de2 already carries the code for all 10 items (items 1-10 merged 28 Nov 2026; R9 n-of-N label merged 43588c9bf on 16 Dec; REQ-1234 wizard fix cfd6e555e). No code change needed; the open part is the live walk.
Live proof: building and installing origin/dev as scratch App inspire-c98-q585 on my-aws.
WAITING build my-aws install scratch App from dev 4b8715de2, then walk
q585r1: build v1.6.2-rc.9 dry-run release from branch head 1eec674e0 (dev 4b8715de2 + docs); settings ~/rcset_q585r1.json (my-aws, catalog amr_ali_cat, App inspire-c98-q585); installer run 661050932250879 submitted 17:08Z. Created so far (D-33 cleanup due): App inspire-c98-q585, workspace folder c98q585.
WAITING 661050932250879 my-aws when SUCCESS: grant walk identity + App SP on a fixture schema (scripts/grant_walk_identity.py), check App ACTIVE and served asset hash, then submit walk1234.mjs (REQ-585 R9 n-of-N / wizard) at 1440x900 and 1280x800 via submit_walk.py --base /Workspace/...; then owned_cleanup.py the App
