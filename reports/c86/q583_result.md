# q583 result (REQ-583)
Step 1: origin/dev (4b8715de2) already satisfies REQ-583. Prior fixes on dev: bbed25e6b (App table labels), cdeba3e49 + c22339fcd (dev warning keeps picked catalogs, Find-data leaves out dev-looking schemas, never empty), 26f8b15bf (per-table env judged on its own name). c37AppTableLabels + c39LabelsUx: 18/18 pass on dev.
REQ-583 FIXED scratch/c98_q583 4b8715de2 already on origin/dev, no new code needed; live walk on my-aws in progress
WAITING build-install my-aws rc_release dry-run then drive_install.py into inspire-c98-q583
