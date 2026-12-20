REQ-226 FIXED 9942af607 test app/backend/test/req226AppIdentityGrantee.test.js
Evidence: the App-identity Permission Required entry (appReadsPermissions, app/backend/implementRoutes.js) passed every unfiltered grant through; it now goes through I.appIdentityReadPermission (app/backend/lib/inspireImplement.js), which keeps only GRANTs to the App service principal read at run time (appReadGrantFor) and drops any group/person grantee. Copy now says: the App identity, not a group, and that the data owner or a workspace admin runs the grant. The audience (viewer) entries keep their own sentence (opensAppSentence, test audienceSentence.test.js, unchanged).
Local: req226 + audienceSentence + noCompanyNames pass (6/6); appReads*/appReadsUser need frontend node_modules (react) not installable here (public registry), so node suites are left to GitHub CI of the branch (serverless node hold).
Not done: no live walk (CI hold / not a UI-layout change; copy only).
DONE 9942af607
