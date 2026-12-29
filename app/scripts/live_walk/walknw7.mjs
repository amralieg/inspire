// NEWWALK-7: one behavioural walk step per row id in nw7Steps.mjs, each at 1440x900 and 1280x800 unless the step runs on one viewport. Prints "<row id> PASS|FAIL <evidence>".
// Run: submit_walk.py --profile my-aws --app <Inspire App URL> walknw7.mjs nw7 -- --session <id> --tables c.s.t1,c.s.t2 [--only REQ-377,...] [--uc ID] [--mvp-app URL] [--failed-uc ID] [--uc2 ID] [--profile NAME] [--sql-history FILE --app-sp ID] [--work-listing FILE] [--diag-listing FILE]
import { runSteps } from './batchlib.mjs';
import { STEPS } from './nw7Steps.mjs';

await runSteps(STEPS, { name: 'nw7' });
