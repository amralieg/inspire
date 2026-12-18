# p1467 result (REQ-1467 live proof, REQ-578 walk)
Build: origin/dev 92ffed835 (contains 35b3f84d6, merge-base checked); dev app zip from package-for-workspace.sh, assets rebuilt with build_assets.py through the internal PyPI proxy, release folder from release.py build (tag v1.6.2-rc.9), staged through a scratch volume, installer notebook run on my-gcp serverless. App inspire-c98-p1467 did not exist before: no job of its service principal was running.
Created (D-33, to delete before DONE): App inspire-c98-p1467; schemas amrali_cat.c98_p1467_stage (volume files) and amrali_cat.c98_p1467_inst; workspace folder /Users/<me>/c98p1467; any dbx_inspire_ai_* job, walks folder and discovery output the runs create.
REQ-1467 BLOCKED not run yet: waiting for the install run
REQ-578 BLOCKED not walked yet: waiting for the install run
WAITING 907066720202330 when TERMINATED SUCCESS: read the run output, prove /api/defaults skips the wizard and the served asset hash equals the build, then run discovery and use-case generation (journey.mjs via submit_walk.py, base /Workspace/..., profile my-gcp), then walk REQ-578 at 1440x900 and 1280x800, then clean up
