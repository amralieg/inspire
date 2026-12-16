# walk608o (REQ-608 review rows) - hybrid build (v1.6.2 wheels/CLIs + dev c048bab06 notebook assets and App zip), continues walk608n 1265df756
Setup: App inspire-c90-walk608n on my-aws, Discover run 816553961276444 TERMINATED SUCCESS, session 17973797248813361. Review walks via submit_walk.py journey.mjs --phase review: desktop 1440x900 run 346588036024888, laptop 1280x800 run 324135359458188 (both TERMINATED SUCCESS).
R01_list PASS hybrid build, 1440x900 and 1280x800: Review list opens, 6 use cases, no console errors, no page errors, no 4xx/5xx; shots R01_list_{desktop,laptop}_light.png; runs 346588036024888 / 324135359458188
R02_detail PASS hybrid build, 1440x900 and 1280x800: opened use case "Segment Customers by Order Behavior" detail, no console errors, no 4xx/5xx; shots R02_detail_{desktop,laptop}_light.png
R03_value PASS hybrid build, 1440x900 and 1280x800: Calculate value, accept and save on an own session; PUT /api/inspire/value/answers 200, POST scope/preview 200, no console errors, no 4xx/5xx; shots R03_value_{desktop,laptop}_light.png
Asset hash: not re-read in these walks; the App had no redeploy after R00 (walk608n: index-B89Kfxt_.js, index-DW2VG1eW.css = dev frontend dist), so same build; this is inferred, not re-checked.
Screenshots and results.json are in the (now deleted) workspace walk folders; not committed.
App failures: none, so no fix branch.
Deleted (D-33): App inspire-c90-walk608n; schemas amr_ali_cat.c90_walk608n_tmp and amr_ali_cat.c90_walk608n_fx (force); workspace folder inspire-install-c90-walk608n incl. walks/ (r608o_desktop, r608o_laptop); local it/ folders. Verified each gone. No other assets created.
Not worked on: other REQ rows; Medium or lower issues.
DONE 47080091fd
