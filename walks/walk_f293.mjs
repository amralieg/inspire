// REQ-293 walk (f293): runs the committed row walk at 1440x900 and 1280x800 against an installed build.
// Usage: node walks/walk_f293.mjs --session <finished Discover run id> --uc <Peer Benchmarking use case id> [--base <app url>]
import { runSpec } from '../app/scripts/live_walk/rowwalk.mjs';
import { spec } from '../app/scripts/live_walk/walk293.mjs';
await runSpec(spec);
