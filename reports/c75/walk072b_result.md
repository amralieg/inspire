# walk072b REQ-072 remaining layouts (my-gcp)
Build: origin/dev c7841cd1b (merged into scratch/c80_walk072b), release built with installer/release.py (tag v1.6.2, assets reused from an earlier v1.6.2 assets folder), installed offline (local_files=1) as scratch App inspire-c80-walk072b on my-gcp. No job of that new App's service principal existed before the install (new App).
REQ-072_Explore BLOCKED not walked: App not installed yet (installer run 733133208243031 FAILED: App compute still STARTING after 5 min; compute is running now, installer re-submitted as run 964270665548604)
REQ-072_Ask BLOCKED same
REQ-072_Scenarios BLOCKED same
REQ-072_Plan BLOCKED same
REQ-072_Re-solve BLOCKED same
Steps still to do after the install: confirm defaults endpoint skips the wizard; run a short Discover (or reuse a finished one) to get use cases whose layouts are explore, ask, scenarios, plan, re-solve; start the five MVP builds in parallel; walk each at 1440x900 and 1280x800 (submit_walk.py with --base /Workspace/...). None of these started: not worked on.
Local helper files (not committed): /home/amr.ali/c80/walk072b/scripts, it/rel (release), it/venv.
Cleanup (D-33): deleted none. Kept: App inspire-c80-walk072b (the install run still needs it); jobs runs 793961898757075 (assets join, finished), 733133208243031 (failed installer), 964270665548604 (running installer) are one-time runs, no job definitions created; workspace folder /Workspace/Users/<me>/c80_walk072b_install (installer inputs, needed by the re-run). No alerts, dashboards or Genie spaces created. Delete App and folder when the walk is closed.
WAITING 964270665548604 installer re-run for inspire-c80-walk072b on my-gcp; when SUCCESS: check wizard skipped, then run Discover and start the five MVP builds
