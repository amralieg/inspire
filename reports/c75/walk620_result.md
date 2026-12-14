# walk620 (REQ-620) result
Install: origin/dev 82d019cfd (v1.6.2-rc.1 local build) on scratch App inspire-c76-walk620 (my-gcp), installed via the workspace installer; the dev deploy script needs --tag and the 358 MB assets tar exceeds the 50 MB import limit, so it was uploaded in 40 MB parts and joined by a serverless job.
Grants made: scratch catalog/schema read plus _inspire to the App SP and the walk user (without them the wizard showed "cannot read this yet").
Discover launched via journey.mjs start (serverless run 519459602939201, rows J01-W09, M01 all PASS), session 1797286736159803643. Discover run still going; journey.mjs review --wait is running as serverless run 249243612277132.
R01 BLOCKED not started: Discover has no finished use cases yet; journey_docs.mjs --session 1797286736159803643 is the next step
R02 BLOCKED not started: same reason
R03 BLOCKED not started: same reason
R04 BLOCKED not started: same reason
WAITING 249243612277132
