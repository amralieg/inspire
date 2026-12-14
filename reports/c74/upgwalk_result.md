# upgwalk: REQ-UPG-01 upgrade rewalk (App inspire-upg2-c72 on my-gcp)
Branch scratch/c74_upgwalk from origin/dev 5f380d04efe34d87276383366021ffeeb771ad99 (includes 5583fc409, 6662cdbbc, 7270d20d4).
REQ-UPG-01-upgrade PASS install run 712689168082432 (workspace installer); served bundle index-B5ESOW2j.js == build, agentVersion v1.6.2-rc.7, envSkipsSetupWizard true; App https://inspire-upg2-c72-8259555029405006.gcp.databricksapps.com. First install try (run 618508803384351) failed on my wrong --schema (needs catalog.schema); nothing deployed.
Walk runs (my-gcp serverless, walk SP, submitted 15:39Z): desktop 1440x900 run 795662356215764; laptop 1280x800 run 762594097339603.
Rows pending: settings-selection, provisional-edit, create-schema, profile-monitor/runs/start, new-run (per viewport).
Walk v1 (runs above) was my script's fault: #/build/<session>/<uc> shows the use case list, nothing selected, so provisional-edit and settings-selection saw no panel (create-schema row GREEN both viewports: no 403, no Permission modal). Profile rows dropped (not in upg7-9 scope; the 'Upgrade profile' text I used has no source).
Walk v2 (script clicks the use case title first, submitted 15:46Z): desktop run 768701041847407; laptop run 344392548863562.
Walk v2 result: create-schema GREEN, but provisional-edit/settings-selection RED because the Build list for N01-U01 shows 'Set a money rule... Set rule' and no value panel; the measure rows live in the MVP wizard, not the Set-rule dialog (run 26220603411083 and a second explore run, desktop). API /api/inspire/value/answers (walk SP) still holds N01-U01 money 1250 USD, kpi revenue, holdout 0.15, yearly $13.4M.
Walk v3 (walks the MVP wizard via Start Use Case MVP, never clicks a build): desktop run 88325834450363; laptop run 950645404346679.
WAITING 88325834450363
