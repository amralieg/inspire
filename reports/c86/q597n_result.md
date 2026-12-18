# q597n: REQ-597 (High)
Already on dev (22e2b692a): 3e3633ce4 (A7 picker locked rows name missing grant and owner), 269cca5d4 (A9 viewer rows name table owner), c9164ef66 (A9/A10/SEC-01 grouped grants), 49a24c900 and 863448ef5 (AT2 inline schema grant), 7ae4d6922 (B1 warehouse CAN_MANAGE). Missing: a live walk as a least-privilege (non-admin) user. No code change needed.
REQ-597 code PASS on origin/dev 22e2b692a: modelAccess, launchModelAccess, implementAppWarehouse: 37/37 pass locally (deps installed via npm ci); noCompanyNames 11/11 pass.
REQ-597 viewport 1440x900 BLOCKED no screenshot: the row's acceptance is install -> run -> create App/job as a non-admin user; every my-* profile signs in as workspace admin, so a walk there would pass trivially and prove nothing. A non-admin test principal does not exist (REQ-758 / DECISION-597-Q1).
REQ-597 viewport 1280x800 BLOCKED same reason as 1440x900.
No App, job, alert, dashboard or Genie space created (D-33: nothing to delete). Not worked: the live least-privilege walk; ledger status unchanged.
BLOCKED no non-admin test principal exists, so the REQ-597 live walk cannot be run (REQ-758 / DECISION-597-Q1)
