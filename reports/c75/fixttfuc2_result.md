# fixttfuc2 result (REQ-0821, REQ-590)

ROOT CAUSE: not the branch's code. Run 574728582269281 passed job parameter `inspire_assets_path` = `.../assets/v1.6.2/a4b8daa6a8fe`, the assets folder of an older build. The notebook raises at `InspireNotebookAssets` (inspire_lib.py line 13291, `raise self.problem(pin["file"], "is from another go/inspire build than this notebook")`) because the folder's `notebook/app_shell.b64` sha256 (9989e9d0...) differs from the pin (ef107660...). The branch changes no pin (0 diff lines on INSPIRE_NOTEBOOK_ASSETS); its build id (`inspire_assets_build_id()`) is `e0415ad0981a`, whose folder exists on my-gcp and its app_shell.b64 sha matches the pin. Both task runs (508681065434448, 64219252511294) show the same error.
FIX: resubmit with `inspire_assets_path` = `/Workspace/Shared/inspire-ai/assets/v1.6.2/e0415ad0981a`. No code change, so no new test: the existing assets-mismatch error already names the cause; the run submitter must derive the path from `inspire_assets_build_id()`. Notebook copies untouched (cmp identical from the base branch).
Workspace notebook lib sha (672c665db27d) equals the branch's app/inspire_lib.py.

R01 PASS root cause named (traceback line above; runs 508681065434448, 64219252511294)
R02 PENDING run 1043458302708092 on my-gcp (job 923806430369561, same parameters as 574728582269281 except assets path and session id): RUNNING past asset load at 60 s (the earlier runs failed there); not failed in the first minutes checked

WAITING 1043458302708092 read job start to first `Parsed N use cases` and stage timings S2..S5 from its task log, compare with 345 s (gcp 209 s)
