import { runSteps } from './batchlib.mjs';
import { STEPS } from './nw7Steps.mjs';

await runSteps(STEPS, { name: 'nw7', reqFirst: true });
