# wddleak1 result: D-LEAK-1
D-LEAK-1 FAIL 327664c63 walk-run none screenshots none. No App walk applies: the row is a publishing/history property, not UI or agent behaviour, so no App was installed (nothing to delete, D-33).
Evidence PASS part: node --test backend/test/noCompanyNames.test.js 11/11 pass on origin/dev 327664c63; app/scripts/ledger_publish.py guard present.
Evidence FAIL part: the leaking commit 93d47abc1b647ef6da3ab2af5149cec91d3ab0a3 ("docs: publish the requirements ledger", 1 file) is NOT an ancestor of dev (compare dev...93d47abc1: ahead 1, behind 7823) and is in no branch head, but GitHub API still serves it by SHA on the PUBLIC repo amralieg/inspire (GET repos/amralieg/inspire/commits/93d47abc1 returns 200). So the 2 company names on 7 lines remain publicly retrievable by SHA. kdleak1 checked only its local mirror clone, which lacks the object.
Not done (destructive / not mine): purge of the dangling object needs a GitHub Support cached-view/sensitive-data removal request or repo-history rewrite by Amr; the 2 names are not in this report. Needs Amr: ask GitHub Support to purge 93d47abc1 (or accept the risk), then recheck that the API returns 404.
DONE 327664c63
