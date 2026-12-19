# g330 result (REQ-330)
Step 1: origin/dev already contains the fix: e885ca4e7 (raw tab-separated Genie copy dropped from answer text; f12_genie_answer_test fail-first), with cr330 earlier; dev head at start cbd61fded. Row stays open only for the live acceptance walk.
Step 3 live proof: dry-run release v1.6.2-rc.9 built from cbd61fded (work /home/amr.ali/c98w/g330/it/work/g330b, settings ~/rcset_g330.json, catalog amrali_cat), installer job submitted on my-gcp as scratch App inspire-c98-g330: run 431911963826168.
Next after the install SUCCESS: Discover, then MVP build (mvp.mjs), then app/scripts/live_walk/walkask330.mjs --mvp-url <App> at 1440x900 and 1280x800; then delete App, job, schemas (D-33).
Not worked on: any other REQ.
REQ-330 PENDING cbd61fded installer run 431911963826168 my-gcp, live Ask walk not yet run
WAITING 431911963826168 my-gcp when the installer run is SUCCESS: submit journey.mjs Discover then mvp.mjs for scratch App inspire-c98-g330 (settings ~/rcset_g330.json, tag v1.6.2-rc.9), then walkask330.mjs both viewports
