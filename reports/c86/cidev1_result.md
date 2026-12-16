# cidev1 result (full CI on origin/dev a996f3f15)

Setup note: app/scripts/ci does not exist on dev a996f3f15 (submit_ci.py and ci_reds.py live only on unmerged fix/c93_ciflake1, whose submitter has an unresolved serverless environment fault). I used the proven submitter ~/release/ci/submit_ci.py (serverless client 4, 105 shards, all at once, no lane cap) and ci_reds.py from fix/c93_ciflake1. A cap-free submit means first-attempt timing reds are expected (see ciflake1 cause B).

R01 WAITING my-uae run 61746143151289 (submitted 20261216T053614Z, 105 tasks, results /Workspace/Users/<me>/inspire_ci/c47/results/a996f3f15b_20261216T053614Z)
R02 WAITING my-gcp run 296317156178014 (submitted 20261216T053624Z, 105 tasks, results .../a996f3f15b_20261216T053624Z)

NOT yet done: red list, previous-dev (8afa88ac4) comparison, severities, test_d_c90_03 verdict, cleanup of the two results folders.
WAITING 61746143151289 my-uae, 296317156178014 my-gcp: when both end run python app/scripts/ci/ci_reds.py (copy from fix/c93_ciflake1) my-uae:61746143151289 my-gcp:296317156178014, then fill the reds, then delete the two results folders.
