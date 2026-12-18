REQ-520 step 1: origin/dev 92c9a45 already satisfies the row: caps landed (24ab694dd B2 caps, 6bb5dedd2 P3, 56f396294 Launch 1040 column, 521397ba6 Review prose cap) with tests app/frontend/test/ui/req520_wideLayout.ui.test.mjs and req520_p3.ui.test.mjs. No fix needed; no code change on this branch except the live walk script app/scripts/live_walk/walk520.mjs.
Install: dry-run release v1.6.2-rc.8 from 92c9a45, installer run 608469413893955 SUCCESS, scratch App inspire-c98-q520 on my-aws.
Walk: walk520.mjs (Home, Start, Launch, Generate data, Run at 1440x900, 1280x800, 2560x1440), run 900625698604174, results /Workspace/Users/<me>/c98q520/walks/q520_20261218T154441Z
To delete at the end (D-33): App inspire-c98-q520, installer and walk jobs/runs, schema created by the install in amr_ali_cat, workspace folder c98q520.
WAITING 900625698604174 my-aws export results folder, fill PASS/FAIL rows per viewport, delete App and jobs, then DONE
q520r1: run 900625698604174 (my-aws) FAILED on 14 of 15 rows. Root cause: walker defect, not product. walk520.mjs took min-left/max-right of every raw leaf and ignored hidden, overlay and padding, while the decided test req520_wideLayout measures the deepest container of the visible leaves by content box and treats 1280 as must-keep (cap not judged). Fixed in app/scripts/live_walk/walk520.mjs (same column definition). Not an infra failure, so no profile switch.
Also seen in that run: REQ-520_RUN_wide console 403 on GET /api/inspire/implement/money (recheck after the fix).
Resubmitted: run 544979295082546 my-aws, results /Workspace/Users/<me>/c98q520/walks/q520r1_20261218T155318Z
To delete at the end (D-33): App inspire-c98-q520, installer and walk jobs/runs, schema created by the install in amr_ali_cat, workspace folder c98q520.
WAITING 544979295082546 my-aws export results folder, fill PASS/FAIL rows per viewport (commit each row and push), delete App and jobs, then DONE
