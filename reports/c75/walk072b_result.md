# walk072b REQ-072 remaining layouts (my-gcp)
Build: origin/dev c7841cd1b (merged into scratch/c80_walk072b), release built with installer/release.py (tag v1.6.2, assets reused from an earlier v1.6.2 assets folder), installed offline (local_files=1) as scratch App inspire-c80-walk072b on my-gcp. No job of that new App's service principal existed before the install (new App).
REQ-072_Explore BLOCKED not walked: App not installed yet (installer run 733133208243031 still RUNNING after 5 min)
REQ-072_Ask BLOCKED same
REQ-072_Scenarios BLOCKED same
REQ-072_Plan BLOCKED same
REQ-072_Re-solve BLOCKED same
Steps still to do after the install: confirm defaults endpoint skips the wizard; run a short Discover (or reuse a finished one) to get use cases whose layouts are explore, ask, scenarios, plan, re-solve; start the five MVP builds in parallel; walk each at 1440x900 and 1280x800 (submit_walk.py with --base /Workspace/...). None of these started: not worked on.
Local helper files (not committed): /home/amr.ali/c80/walk072b/scripts, it/rel (release), it/venv.
WAITING 733133208243031 installer for inspire-c80-walk072b on my-gcp; when SUCCESS: check wizard skipped, then run Discover and start the five MVP builds
