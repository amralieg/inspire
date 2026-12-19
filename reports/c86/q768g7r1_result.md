# q768g7r1 (continues q768g7): REQ-768 (value numbers relatable to the data)

REQ-768 FIXED origin/dev b27a6ed39 already contains q768m's fix 7e27c4988 (merged: `git merge-base --is-ancestor 7e27c4988 origin/dev` true). The edit wizard (Keep this number / Let me add manually / Recalculate) exists in app/frontend/src/components/ValueEditPanel.jsx. No new code needed; proof is one serverless test run on dev.
Screen parts of the row are not walked now (REQ-AUD-16, walk is the last step on the final build).
Run 565795228996802 (my-aws, backend 1/1, b27a6ed39) FAILED with "RuntimeError: no test files selected": tests never ran. Root cause: the previous builder passed globs "backend/test/valueCasePlan*.test.js,..." but app/scripts/serverless_ci_runner.py collect() fnmatches against repo-relative paths ("app/backend/test/...") or the bare basename, so a path glob rooted at app/ matches nothing. Not infrastructure, not a product failure. A bare-basename glob ("valueCasePlan*.test.js") would have matched.
Serverless node suites are under the D-G13-14 hold (node absent, REQ-1471 only added a refusal), so no resubmit; proof moves to GitHub CI of this branch (workflow_dispatch on ci.yml).
