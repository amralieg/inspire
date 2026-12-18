# c104w07s: REQ-616 live walk of origin/dev d136a950c on my-aws

Build: dry-run release v1.6.2-rc.9-dry from dev d136a950c (leak scan 0 hits, nothing published). Scratch App inspire-c98-c104w07s, catalog amr_ali_cat, folder c98c104w07s. No prior c104w07 branch existed on the remote; started from origin/dev.
Installer run 334192178733959 submitted 20:26Z on my-aws.
Created (for D-33 cleanup): App inspire-c98-c104w07s, installer job run above, workspace folder /Users/<me>/c98c104w07s, walk folders under /Workspace/Users/<me>/c98c104w07s_walks.
Next: when the install run ends, prove the wizard is skipped via the defaults endpoint, then walk walk616, walk616m, walk616_archive, walk616_noeffect at 1440x900 and 1280x800 and record one line per row.

c104w07sr1: installer run 334192178733959 TERMINATED SUCCESS on my-aws; App inspire-c98-c104w07s RUNNING at https://inspire-c98-c104w07s-7474654331476930.aws.databricksapps.com.
Walks submitted 20:36-20:40Z on my-aws, results under /Workspace/Users/<me>/c98c104w07s_walks/<name>_<ts>: probe800 (wizard-skipped + asset hash) 371761171567281; walk616 desktop 543109154917612, laptop 788505931011094; walk616m desktop 84509509712006, laptop 237430299888484; walk616_archive desktop 695418334477861, laptop 294619201588765; walk616_noeffect desktop 222042958521578, laptop 996876410627733.
Created for D-33 cleanup: App inspire-c98-c104w07s, installer job, workspace folder c98c104w07s, walk folders c98c104w07s_walks.
WAITING 371761171567281,543109154917612,788505931011094,84509509712006,237430299888484,695418334477861,294619201588765,222042958521578,996876410627733 my-aws when all end: export results from /Workspace/Users/amr.ali@databricks.com/c98c104w07s_walks/*, record one PASS/FAIL line per REQ-616 row from probe800 and the walks (screenshots, console, 4xx/5xx), then D-33 cleanup of the App and jobs
