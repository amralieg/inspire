# q768g7: REQ-768 (value numbers relatable to the data)

REQ-768 FIXED origin/dev b27a6ed39 already contains q768m's fix 7e27c4988 (merged: `git merge-base --is-ancestor 7e27c4988 origin/dev` true). The edit wizard (Keep this number / Let me add manually / Recalculate) exists in app/frontend/src/components/ValueEditPanel.jsx. No new code needed; proof is one serverless test run on dev.
Screen parts of the row are not walked now (REQ-AUD-16, walk is the last step on the final build).
WAITING 565795228996802 my-aws read the run result (backend files valueCasePlan*, c24BVal, fx37ModelBody, valueSanityBound on b27a6ed39); all pass then write DONE with that run id
