# walkdevr1d (REQ-574, REQ-620), my-gcp
Open rows from walkdevr1c: D02-D05 write rows at 1280x800 (desktop 1440x900 already PASS in run 934949311273244).
Build: origin/dev 09b029362; release files (app zip, assets tar, manifest) reused byte-identical from the sibling walkgenie4 build of the same SHA, sha256 checked against manifest.
Walk tooling: cherry-picked the --vp fix for journey_docs.mjs (conflicts with dev resolved, viewportArg test 3/3).
Install run 1091442196451202 FAILED (platform: App compute still STARTING after 5 min); resubmitted as run 822282626516393 on App inspire-c96-walkdevr1d.
NEXT: when 822282626516393 SUCCEEDS: health build.sha, defaults (wizard skipped), asset hash; grant fixture schema amrali_cat.c96_walkdevr1d_fx to App SP 32bc44f3 and walk SP; journey.mjs --phase start (Discover), then journey_docs.mjs --vp laptop --session ID.
CREATED (D-33, delete at the end): App inspire-c96-walkdevr1d; folder /Workspace/Users/amr.ali@databricks.com/inspire-install-c96-walkdevr1d; schemas amrali_semunity.c96_walkdevr1d_tmp (volume rel, 358 MB tar), amrali_semunity.c96_walkdevr1d_inst, amrali_cat.c96_walkdevr1d_fx; Discover job of the App; walks folders to come; serverless runs are submit-runs (no job object).
WAITING 822282626516393 installer run, then walk
