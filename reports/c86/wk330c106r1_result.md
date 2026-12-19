# wk330c106r1 (continues wk330c106; REQ-330 live walk) result

Dev tip walked: 18c9caed5. Branch scratch/c98_wk330c106 from origin/dev.

Earlier attempts (origin/scratch/c98_q330, q330n, q330g7, q330g7r1): all NOT-WALKABLE on a bare installer App. The check needs a delivered MVP App with a built Genie space and Genie rows (discovery + MVP build), so this walk builds one. Unit proof f12_genie_answer_test.py = 16 passed on q330n.

Setup state (work folder ~/c98w/wk330c106, Arclet inspire-w14; paths are not in git):
- Settings ~/rcset_wk330c106.json (profile my-aws, warehouse 7c313dcbcd3119c1, schema amr_ali_cat.c98_wk330c106_inst, scratch App inspire-c98-wk330c106, workspace folder c98wk330c106). SDK venv it/venv.
- Dry-run release v1.6.2-rc.8 built from dev 18c9caed5 (it/work/v1.6.2-rc.8-dry; assets extracted to it/assets for rc_release --assets).
- Installer job submitted on my-aws: run 85349484241184 (05:13Z).

Next steps for the continuing session:
1. Read run 85349484241184 (databricks runs get --run-id 85349484241184 --profile my-aws); if SUCCESS: databricks apps get inspire-c98-wk330c106 --profile my-aws must show RUNNING; prove setup wizard skipped (defaults endpoint) and served asset hash = build.
2. Launch discovery + one MVP build on a fixture (walk script lifecycle.mjs or journey.mjs; fixture with a payment-method orders table, 3000 rows, as mvpapp_reqs.mjs expects), then run mvpapp_reqs.mjs --rows 330 --vp desktop and laptop against the delivered MVP App via submit_walk.py (my-aws, --base /Workspace/Users/amr.ali@databricks.com/walks, '--' before the walk's own args). Compare the answer's order count with SQL.
3. D-33 cleanup: App inspire-c98-wk330c106, any MVP App/jobs/dashboard/Genie space, schema amr_ali_cat.c98_wk330c106_inst.

REQ-330 WAITING (no PASS/FAIL yet; install not yet read)

Continuation wk330c106r1: installer run 85349484241184 TERMINATED SUCCESS (my-aws, v1.6.2-rc.8 dry-run from dev 18c9caed5). App inspire-c98-wk330c106 RUNNING at https://inspire-c98-wk330c106-7474654331476930.aws.databricksapps.com. Prior work folder was on another Arclet and is gone; rebuilding fixture next.
