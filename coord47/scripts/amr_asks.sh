#!/usr/bin/env bash
# OPEN: step 4a+4 C47-CUJ-A14 (v5: BROWSE moves to catalog inspire_kinds_rc7 for the walk SP during the run, revoked on exit); questions Q10 REQ-AUD-01d value reads, Q11 REQ-023 launcher rename, Q12 rates keep 1 decimal or whole numbers; Q13 docs step strip wrap vs one row (c52); step 10 C52-B12-RED fail-first CI run; step 11 delete 2 probe branches; Q14 V1 value box vs diagram (c52); step 12 BUG-21b fail-first run; Q15 Kinds step speed (c52)
# Every open ask for Amr from inspire coordinator 51 (was 50), in one run. Each step prints what it changes and reads it back.
# Steps that are already done are skipped, so running it twice is safe. Questions that need words, not a grant, are printed at the end.
# Run:  bash ~/workspace/inspire-ops/coord47/scripts/amr_asks.sh
set -uo pipefail
P=my-uae
D=$(cd "$(dirname "$0")" && pwd)
echo "Signed in as $(databricks current-user me -p $P -o json | python3 -c 'import json,sys; print(json.load(sys.stdin)["userName"])') on $P"; echo

echo "== 1/8 C47-CUJ-C-F02: READ METADATA on schema inspire_kinds_rc7.c47_walk for App inspire-rc2g-uae's SP (unblocks Build MVP, T-E2E-04..06)"
if databricks grants get schema inspire_kinds_rc7.c47_walk --principal 2b2934d4-dc9f-4b87-9444-27cc4b82cc01 -p $P -o json | grep -q READ_METADATA; then
  echo "already granted, skipped"
else
  bash "$D/grant_app_read_metadata.sh" --yes
fi; echo

echo "== 2/8 C47-UPG-01: CAN_RUN on folder 3043451910924308 for walk SP inspire_test_nonadmin (unblocks the upgrade test seed)"
if databricks permissions get directories 3043451910924308 -p $P -o json | python3 -c '
import json,sys; d=json.load(sys.stdin)
sys.exit(0 if any(a.get("service_principal_name")=="7332c15d-aa7c-4a22-b18f-86b3d7e1f16f" for a in d.get("access_control_list",[])) else 1)'; then
  echo "already granted, skipped"
else
  bash "$D/grant_upg_seed.sh" b --yes
fi; echo

echo "== 3/8 C47-WALK-B4 / L-504: let warehouse 'Amr Warehouse' (0ece1cdc84e98661, X-Small serverless, used by App inspire-rc2g-uae) scale out to 3 clusters under load (today max 1; walkers hit the App's 50 s deadline when it queues). Costs only while busy; auto-stop unchanged"
cur=$(databricks warehouses get 0ece1cdc84e98661 -p $P -o json | python3 -c 'import json,sys; print(json.load(sys.stdin).get("max_num_clusters"))')
if [ "${cur:-1}" -ge 3 ]; then echo "already max_num_clusters=$cur, skipped"; else
  databricks warehouses get 0ece1cdc84e98661 -p $P -o json | python3 -c '
import json,sys; d=json.load(sys.stdin)
keep=["name","cluster_size","min_num_clusters","auto_stop_mins","enable_serverless_compute","warehouse_type","spot_instance_policy","enable_photon","channel","tags"]
e={k:d[k] for k in keep if k in d}; e["max_num_clusters"]=3; print(json.dumps(e))' > /tmp/amr_wh_edit.json
  databricks warehouses edit 0ece1cdc84e98661 -p $P --no-wait --json @/tmp/amr_wh_edit.json && sleep 3
  databricks warehouses get 0ece1cdc84e98661 -p $P -o json | python3 -c 'import json,sys; d=json.load(sys.stdin); print("now:", d["name"], d["cluster_size"], "clusters", d["min_num_clusters"], "-", d["max_num_clusters"])'
fi; echo

echo "== 4a C47-CUJ-A14 DRY v6 (c52 09:00Z: v5 dry aborted because the table view showed no BROWSE right after the grant; v6 retries 60 s then accepts BROWSE confirmed on the catalog; the no-read rule is unchanged) (sends NOTHING: no request, no email, no SELECT grant). v4 failed: BROWSE is not valid on a schema (privilege model 1.0), and left temp schema c47a_a14 behind (dropped now by this step). v5: UC lists a table to the walk SP only if it holds a privilege on it, and BROWSE is the one that withholds SELECT, so the walk SP gets BROWSE on catalog inspire_kinds_rc7 + USE SCHEMA on temp schema c47a_a14 for the length of the run. BROWSE exposes to it the NAMES, comments, column names and owners of every schema and table in that catalog (no rows, no values); the App SP already holds it there. Revoked and schema dropped on every exit, then read back. ~20 min"
if [ -f ~/.c51/a14_dry_ok ]; then echo "already passed $(cat ~/.c51/a14_dry_ok), skipped"; else
  git -C ~/workspace/inspire-ops fetch -q origin state/c52-cuj-a14
  W=$(mktemp -d /tmp/amr_a14d.XXXX); git -C ~/workspace/inspire-ops worktree add -q --detach "$W" origin/state/c52-cuj-a14
  trap 'git -C ~/workspace/inspire-ops worktree remove --force "$W" 2>/dev/null' EXIT
  WALK="$W/coord47/walk/cuj_a" bash "$D/a14_c51.sh" --dry 2>&1 | tee /tmp/amr_a14_dry.log
  if grep -q '^A14_DRY_OK' /tmp/amr_a14_dry.log; then mkdir -p ~/.c51; date -u +%FT%TZ > ~/.c51/a14_dry_ok; echo "   dry passed: tell coordinator 52"; else echo "   dry did not pass: nothing was sent; tell coordinator 52"; fi
  git -C ~/workspace/inspire-ops worktree remove --force "$W"; trap - EXIT
fi; echo

echo "== 4/8 C47-CUJ-A14 v7 (c52 09:15Z: the 08:56Z try stopped before sending because the probe row showed 'app' not 'person', likely the App's listing had not seen the new table yet; v7 waits 60 s and also refuses if the walk SP can read through the schema) (runs only after step 4a passed; sends you AT MOST ONE email): granted leg of the access-request journey. Same setup as 4a (BROWSE on catalog inspire_kinds_rc7 + USE SCHEMA on temp schema c47a_a14, no SELECT), the walk SP sends you ONE access request (one email), the script grants SELECT on the temp table, the walk sees it, then revoke + drop + read back. A second email is blocked by ~/.c51/a14_sent. Up to ~35 min"
if [ -f ~/.c49/a14_done ]; then echo "already ran $(cat ~/.c49/a14_done), skipped"
elif [ ! -f "$D/a14_ready" ]; then echo "HELD by coordinator 52 (updated 17:15Z): integ39 is live since ~16:45Z, but the Check Access Now fix (REQ-828, request reached the owner yet the grid showed nothing) is in integ40+ (integ42 is the install target, building now). The walk also runs with Jobs retries off now (state/c52-cuj-a14), so no duplicate emails. Coordinator 52 creates coord47/scripts/a14_ready when integ42 is live. Skipped"
elif [ ! -f ~/.c51/a14_dry_ok ]; then echo "not yet: step 4a (dry) has not passed. Skipped"; else
  git -C ~/workspace/inspire-ops fetch -q origin state/c52-cuj-a14
  W=$(mktemp -d /tmp/amr_a14.XXXX); git -C ~/workspace/inspire-ops worktree add -q --detach "$W" origin/state/c52-cuj-a14
  trap 'git -C ~/workspace/inspire-ops worktree remove --force "$W" 2>/dev/null' EXIT
  WALK="$W/coord47/walk/cuj_a" bash "$D/a14_c51.sh" 2>&1 | tee /tmp/amr_a14.log
  # done only when the walk itself passed (the script exits 0 even when the walk fails)
  if grep -q '^walk [0-9]*: TERMINATED SUCCESS' /tmp/amr_a14.log && ! grep -q '^FAIL ' /tmp/amr_a14.log; then mkdir -p ~/.c49; date -u +%FT%TZ > ~/.c49/a14_done; else echo "   A14 walk did not pass: not marked done; coordinator 52 will tell you when to run it again"; fi
  git -C ~/workspace/inspire-ops worktree remove --force "$W"; trap - EXIT
fi; echo

echo "== 5/8 C47-CUJ-C-F08: CREATE SCHEMA on catalog inspire_kinds_rc7 for walk SP inspire_test_nonadmin (Build MVP creates its output schema as the person; today it has only USE CATALOG). Same privilege you gave the upgrade SP on 12-07"
if databricks grants get catalog inspire_kinds_rc7 --principal 7332c15d-aa7c-4a22-b18f-86b3d7e1f16f -p $P -o json | grep -q CREATE_SCHEMA; then echo "already granted, skipped"; else
  databricks grants update catalog inspire_kinds_rc7 -p $P --json '{"changes":[{"principal":"7332c15d-aa7c-4a22-b18f-86b3d7e1f16f","add":["CREATE_SCHEMA"]}]}' >/dev/null
  databricks grants get catalog inspire_kinds_rc7 --principal 7332c15d-aa7c-4a22-b18f-86b3d7e1f16f -p $P -o json
fi; echo

echo "== 6/8 C47-UPG-01b: CAN_READ on folder 3043451910924308 for App inspire-c47-upg's own SP f3957f98 (v1.6.0 checks its notebook as the App, which cannot see the folder)"
if databricks permissions get directories 3043451910924308 -p $P -o json | grep -q f3957f98-51ce-4613-8448-42e01ba084e6; then echo "already granted, skipped"; else
  databricks permissions update directories 3043451910924308 -p $P --json '{"access_control_list":[{"service_principal_name":"f3957f98-51ce-4613-8448-42e01ba084e6","permission_level":"CAN_READ"}]}' >/dev/null
  databricks permissions get directories 3043451910924308 -p $P -o json | python3 -c 'import json,sys;[print("  ",a.get("display_name") or a.get("user_name") or a.get("group_name"),[x["permission_level"] for x in a["all_permissions"]]) for a in json.load(sys.stdin)["access_control_list"]]'
fi; echo

echo "== 7/8 C47-CI-05: one-time run of 4 loopback python tests on ONE throwaway single-node job cluster (Standard_D8ds_v5, gone when done, no notifications). The agent's submit was refused by the safety classifier"
if [ -f ~/.c49/ci05_classic_done ]; then echo "already submitted $(cat ~/.c49/ci05_classic_done), skipped"; else
  git -C ~/workspace/inspire-ops fetch -q origin state/c47-cuj-c
  T=$(mktemp -d /tmp/amr_ci05.XXXX); git -C ~/workspace/inspire-ops show origin/state/c47-cuj-c:coord47/walk/cuj_c/ci05/classic_rerun.py > "$T/classic_rerun.py"
  if out=$(python3 "$T/classic_rerun.py"); then echo "$out"; mkdir -p ~/.c49; echo "$out" > ~/.c49/ci05_classic_done; fi
fi; echo

echo "== 8/8 C47-UPG-01c: CAN_READ on your folder /Users/amr.ali@databricks.com/inspire-ai (3043451910924307) for the scratch upgrade App's SP f3957f98 (inspire-c47-upg). v1.6.0's job runs as that SP and reads its assets there (it reported manifest.json 'missing'). One read grant on the parent instead of one per subfolder. Read-only"
if databricks permissions get directories 3043451910924307 -p $P -o json | grep -q f3957f98-51ce-4613-8448-42e01ba084e6; then echo "already granted, skipped"; else
  databricks permissions update directories 3043451910924307 -p $P --json '{"access_control_list":[{"service_principal_name":"f3957f98-51ce-4613-8448-42e01ba084e6","permission_level":"CAN_READ"}]}' >/dev/null
  databricks permissions get directories 3043451910924307 -p $P -o json | python3 -c 'import json,sys;[print("  ",a.get("display_name") or a.get("user_name") or a.get("group_name"),[x["permission_level"] for x in a["all_permissions"]]) for a in json.load(sys.stdin)["access_control_list"]]'
fi; echo

echo "== 9 C47-UPG-04c: READ METADATA on schema inspire_kinds_rc7.c47_walk for the scratch upgrade App inspire-c47-upg's SP f3957f98 (same grant you gave App inspire-rc2g-uae's SP in step 1; read-only; lets the upgrade test build an MVP and prove it survives the upgrade)"
SPU=f3957f98-51ce-4613-8448-42e01ba084e6
if databricks grants get schema inspire_kinds_rc7.c47_walk --principal $SPU -p $P -o json | grep -q READ_METADATA; then
  echo "already granted, skipped"
else
  databricks grants update schema inspire_kinds_rc7.c47_walk -p $P --json "{\"changes\":[{\"principal\":\"$SPU\",\"add\":[\"READ_METADATA\"]}]}" >/dev/null && echo "granted"
  databricks grants get schema inspire_kinds_rc7.c47_walk --principal $SPU -p $P -o json
fi; echo

echo "== 10 C52-B12-RED (coordinator 52, 08:35Z): the fail-first CI run for bug B12 (run header shows 'Provisional estimate (USD) \$0' next to a \$37.8M total). The fix lane/c47_i38_prov0 b8dc44e32 is green (run 614954341615530) but its red proof was never run: the builder's 4th CI submit and then the coordinator's re-dispatch were refused by the safety classifier (over the submit cap / undermining oversight), so agents will not run it. This step runs ONE UI test file on serverless (my-uae, no notifications) against probe branch lane/c47_i38_prov0_redprobe d819fb575 (test + harness, fix reverted). Expect the B12 test RED. ~10 min. Skip it if you prefer: B12 then stays out of the integration build."
if [ -f ~/.c52/b12_red_run ]; then echo "already submitted: run $(cat ~/.c52/b12_red_run), skipped"; else
  X=$(mktemp -d /tmp/c52_amr_b12.XXXX); git clone -q -b state/c51-runner-fonts https://github.com/amralieg/inspire-ops "$X/ops" && \
  /usr/bin/python3.12 "$X/ops/coord47/ci/submit_ci.py" d819fb575 --uifile req609Kinds.ui.test.mjs --label amr-b12-red | tee "$X/submit.log" | tail -3
  rid=$(grep -oE 'run[_ ]id[^0-9]*[0-9]{9,}' "$X/submit.log" | grep -oE '[0-9]{9,}' | head -1)
  [ -n "$rid" ] && mkdir -p ~/.c52 && echo "$rid" > ~/.c52/b12_red_run && echo "submitted run $rid (coordinator 52 collects it)"
fi; echo

echo "== 11 C52-CLEANUP (coordinator 52, 09:45Z, list extended 15:35Z): delete finished test-only probe/tmp branches on github.com/amralieg/inspire (their red runs are recorded: B12 350204129460490, FND-C52-02 1021130991143673). The agents' branch delete was refused by the permission system. Harmless to skip."
for b in lane/c47_i38_prov0_redprobe lane/c47_i39_failclosed_red tmp/c52_b52_red tmp/c52_b52_red2 tmp/c52_b33_sib_red tmp/c52_b30_regen tmp/c52_b19_before tmp/c52_b19_regen tmp/c47_i40_gaps_red tmp/c52_b60_diag lane/c47_i41_pptx_money_fb tmp/c52_bug21b_red tmp/c52_b84_red tmp/c52_b90_red tmp/c52_b86_regen tmp/c52_b90_red2 tmp/c52_b90_red tmp/c52_b117_regen tmp/c52_b117_regen2; do
  if git ls-remote --exit-code https://github.com/amralieg/inspire "refs/heads/$b" >/dev/null 2>&1; then
    git -C ~/workspace/inspire push -q origin --delete "$b" && echo "deleted $b"
  else echo "$b already gone, skipped"; fi
done; echo

echo "== 12 C52-BUG21B-RED (coordinator 52, 18:00Z): fail-first CI run for the BUG-21 follow-up (the bulk value worker read the run currency once, so a bulk re-save in a fresh browser can write USD into an AED run). Fix lane/c47_i41_bug21b 40a96e5c6; the builder's red submit was refused by the safety classifier (over its cap), so agents will not run it. This runs ONE UI test file on serverless (my-uae, no notifications) on integ40 64af76b7b plus only the new test file (branch tmp/c52_bug21b_red, created by this step). Expect the test RED. ~10 min. Skip it if you prefer: the fix then waits for its green run in integ41 only."
if [ -f ~/.c52/bug21b_red_run ]; then echo "already submitted: run $(cat ~/.c52/bug21b_red_run), skipped"; else
  X=$(mktemp -d /tmp/c52_amr_b21b.XXXX)
  git clone -q https://github.com/amralieg/inspire "$X/in" && git -C "$X/in" checkout -q 64af76b7b915428bef63722d5b26f8af6e68976b && \
  git -C "$X/in" show 40a96e5c6:app/frontend/test/ui/c47BulkCurrencyLate.test.mjs > "$X/in/app/frontend/test/ui/c47BulkCurrencyLate.test.mjs" && \
  git -C "$X/in" add -A && git -C "$X/in" -c user.name="Amr (asks step 12)" -c user.email=16246309+amralieg@users.noreply.github.com commit -qm "test: BUG-21b fail-first probe (test only)" && \
  git -C "$X/in" push -q origin HEAD:refs/heads/tmp/c52_bug21b_red && R=$(git -C "$X/in" rev-parse HEAD) && \
  git clone -q -b state/c52-runner https://github.com/amralieg/inspire-ops "$X/ops" && \
  /usr/bin/python3.12 "$X/ops/coord47/ci/submit_ci.py" "$R" --uifile c47BulkCurrencyLate.test.mjs --label amr-bug21b-red | tee "$X/submit.log" | tail -2
  rid=$(grep -oE 'run[_ ]id[^0-9]*[0-9]{9,}' "$X/submit.log" | grep -oE '[0-9]{9,}' | head -1)
  [ -n "$rid" ] && mkdir -p ~/.c52 && echo "$rid" > ~/.c52/bug21b_red_run && echo "submitted run $rid (coordinator 52 collects it)"
fi; echo

mkdir -p ~/.c49 && date -u +%FT%TZ > ~/.c49/amr_asks_ran
cat <<'EOF'
== Done. Questions that need an answer in chat (no grant):
  (answered 15:40Z: default, rebuild probe in-repo, D-AMR-12) Q1 REQ-608/640: where is ui-flow-review's probe.js (it was ~/.claude/skills/ui-flow-review/probe.js on your old Mac)? Paste it or name the path.
  (answered 15:40Z: no, D-AMR-12) Q2 REQ-125: anything wanted beyond the existing resizable split pane? (yes + what / no)
  (answered: Q3 approved, D-AMR-06) Q3 C47-CUJ-C-F07: the safety classifier refused a walk job that presses Build MVP on our own c47c_ test use cases (3 test MVPs, no failure email, uninstalled at the end). Do you approve the CUJ-C sessions submitting those build walks? (yes / no)
  (answered: Q4 = b, D-AMR-07) Q4 C10 generated-App alerts: saving an alert requires a recipient email, and agents never enter one (no subscriptions). Pick: (a) a sink address you accept for walk-only alerts, deleted right after / (b) product change: an alert may be saved with no recipient (paused or in-app only), coordinator recommends (b), it matches your "no subscriber by default" call D-AMR-03 / (c) leave save, pause and delete untested
  (answered 15:40Z: agents may, D-AMR-08) Q5 MVP uninstall: the agents' uninstall of WS-DEPLOYWALK's test MVP was denied by the permission system. Press "Uninstall this use case" (twice: AI004UC006, AI004UC007) on the Build page of session 179667240474257831 in App inspire-rc2g-uae, or say "agents may uninstall their own test MVPs"
  (answered 15:40Z: keep daily + wizard can change it, INS-AMR-02) Q6 MVP default schedule: a built MVP job gets a daily 06:00 UTC schedule by default. Keep daily as the product default, or no schedule? (keep / none)
  (answered 15:40Z: replace, D-AMR-09) Q7 Build card value: after a build the card still shows the pre-build "$90K provisional" next to the built result ($0). Replace, or keep both with an explanation? (replace / explain)
  (answered 15:40Z: a yes, b no, D-AMR-10) Q8 REQ-803 speed: (a) classify under 10 s needs a faster model or lower reasoning effort: allow? (yes/no) (b) the run check could save 5-8 s on large picks if the App token may read which tables it has direct write grants on (rule RC5-597-05 forbids it today): allow? (yes/no)
  (answered 15:40Z: new, D-AMR-11) Q9 REQ-104 (O-04): Build Now on a sibling use case: create a NEW suffixed App (what it does now, same as the wizard's standard path; coordinator 50 keeps this as the provisional default, D-C50-03) or JOIN the existing domain App (what Build custom defaults to)? (new / join)
  (decided by c52 under INS-AMR-16: flag stays OFF for now, D-C52-20) Q10 REQ-AUD-01d: the Discover job runs as the App and may read only tables you (the person) proved readable at launch, refusing masked or row-filtered ones, exactly like Discover profiling today. OK for it to also run aggregate value reads (record counts, sums, averages per group) on those tables, so the top 20 use cases arrive with a calculated value? Building it behind a flag that is OFF; the flag is only switched on after your yes. (yes / no)
  (decided by c52 under INS-AMR-16: yes, launcher only, D-C52-20) Q11 REQ-023 rename: today only managers of the Inspire App may rename a use case (route policy), so the person who launched a Discover can build MVPs from it but not rename its use cases. REQ-023 says "Users can edit use case names". Should the session's launcher also be able to rename the use cases of their own session? Coordinator recommends yes (launcher of that session only; other sessions stay manager-only). Until you answer it stays manager-only. (yes / no)
  (decided by c52 under INS-AMR-16: b, D-C52-16) Q12 Rates and percentages: integ35's number rule (D-AMR-02 / REQ-821b) shows whole numbers everywhere, so ~10 shell tests that still expect decimals fail (e.g. '▲ 20.0%' now '▲ 20%', '25.5%' now '26%', '$1.23M' now '$1.2M', 'Growth 7.7%' now '8%'; one test is titled "a rate or an average keeps its decimals"). The safety check refuses agents changing these test expectations. Pick: (a) rates/percentages/averages keep 1 decimal (agents change the product, tests stay as they are), or (b) whole numbers everywhere is right (then the test edits on lane/c47_i37_sh_round need a human or your OK). Related: kpi.test.mjs expects '0.4 points of churn rate' while D-C47-06 says a non-zero amount under 1 reads '<1 ...' (the product now does '<1'). Default until you answer: no change, these ~11 stay red and are listed in the merge gate. UPDATE c52 15:15Z (b47): (a) cannot be built without breaking GREEN decided tests: c51UnderOne.test.mjs:6 (D-C47-06 '<1 points of churn rate' vs kpi.test.mjs:33 '0.4 points'), format.test.mjs:61-73 + change_cases.json ('20%', '<1%' vs kpi-compare '▲ 20.0%', '▲ 0.1%'), whole.test.mjs:56 (REQ-821b '1.2M' vs shell.test.mjs:38 '$1.23M'). The red tests are older than these decisions. Coordinator 52 now recommends (b): whole numbers is right, and the ~13 old red shell tests are updated to the decided values (needs your OK, since agents may not change decided tests).
  (decided by c52 under INS-AMR-16: a, D-C52-17) Q13 Docs step strip (Generate documents dialog): two decided tests contradict. RC11K3-K12-04 (c28Dialog.test.mjs:190, 74b7de0a7) says the 9-step bar WRAPS so every step shows with no horizontal clip; REQ-608 docs#4 (13960aed9, live since integ36; c22S5w.ui.test.mjs) says ONE ROW that scrolls sideways. Agents may not change a decided test. Coordinator 52 recommends docs#4 (newer, live) and retiring K12-04's wrap assertion. Pick: (a) one row + scroll (docs#4) / (b) wrap (K12-04)
  (decided by c52 under INS-AMR-16: a, D-C52-18) Q14 Value dialog check V1 (REQ-492, fx96ValueVisuals.ui.test.mjs:44): the test expects the rounded value box ('$752K', 3 significant digits per decided REQ-544 / C47-CUJ-B-BUG-22, c7cf85361) to equal the diagram result, which is full precision by the same decision ('$751,680'). Both cannot hold. Agents may not change a decided test. Coordinator 52 recommends (a): V1 compares the diagram result with the formula line ('... = $751,680 a year', same amount prop), the box keeps rounding. Pick: (a) compare with the formula line / (b) the box shows full precision too (undoes REQ-544 for this box)
  (decided by c52 under INS-AMR-16: a, D-C52-19) Q15 Value wizard Kinds step speed (CUJ-B B05/B10, REQ-AUD/case-plan): measured on the live App: first (cold) call 56 s, repeat 8 s. About 48 s is 3 reasoning-model calls in a row (anchor, factor top-up, plan; databricks-gpt-6-astra); SQL + review ~8 s. D-AMR-10(a) allowed a faster model only for classify, so agents may not change these. Pick: (a) lower reasoning effort / faster model for the anchor + top-up only (expect ~15-25 s saved; the anchor range wording can shift and move the plan target a little) [coordinator 52 recommends (a)] / (b) (a) plus run anchor and plan in parallel (under 30 s; the plan then starts from the generic range, so its values can move more) / (c) keep as is (first call ~56 s; walks wait longer)
  Q16 Locked-catalog walk (REQ-521/522 live): no test schema exists where the walk user has BROWSE but not SELECT, so the App correctly shows the test schema as Accessible (account users inherit USE_SCHEMA on inspire_kinds). Granting BROWSE-only on a purpose-made walk schema is a permission change agents must not make. Grant it (one admin SQL: GRANT BROWSE ON SCHEMA <walk schema> TO <walk user>), or accept the existing backend tests as proof? (grant / accept)  Default: accept, D-C52-36.
EOF
