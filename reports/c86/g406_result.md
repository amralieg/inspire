REQ-406 NOT-WALKABLE d28e84d1d (origin/dev tip; feature already on dev in 389370b46, 93b964d54, 6744a3559, test aec49d941): Request access is the primary button on the Permission Required dialog and lands in the workspace Request for Access form. No code change on this branch.
Tests run here on dev tip: backend/test/accessRequest.test.js 20 pass 0 fail; frontend/test/accessRequest.test.mjs 9 pass 0 fail (after npm ci in app/frontend). Node suites not submitted serverless (D-G13-14 hold); dev tip GitHub CI run 50487585831 was pending when checked.
Live walk not run: Permission Required needs an identity that cannot read a table the App's service principal can; the my-* walk identity reads every object (q406r1, 5 walks on my-gcp, 88 catalog rows all Accessible). Same finding as yreq406.
Created assets (D-33): none. Skipped: none. Not mine, still to be deleted by q406r1's owner: App inspire-c98-q406, installer run 174901874847291, workspace folder c98q406, schemas in c98_inst1410g.
Lines added/removed: src 0/0, tests 0/0.
DONE d28e84d1d
