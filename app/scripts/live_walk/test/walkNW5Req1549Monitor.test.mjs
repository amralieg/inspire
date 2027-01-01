import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { SPECS } from '../walkNW5.mjs';
const spec = SPECS.find((s) => s.id === 'REQ-1549');
const fl = (lines) => `<main><pre>${lines.join('\n')}</pre></main>`;
const steps = ['go/inspire has completed selection filters: Table reference filter: 30 in, 30 kept, 0 dropped', 'go/inspire has completed selection filters: Llm dedup filter: 30 in, 23 kept, 7 dropped'];
const noise = ['2026-12-31 13:48:50 - DatabricksInspire - INFO - 🔴 Quality filter [Good]: Acceptable label 3', "2026-12-31 13:52:09 - DatabricksInspire - INFO - [STRATEGY-ALIGN] AI072UC003: KPI 'Share of orders' filter column 2", 'go/inspire needs attention while app speed: App speed on Delta tables: ai072uc003: the filter 4 is slow'];
dryRunSuite(test, assert, spec, fl([...steps, ...noise]), [['a selection filter step without a dropped count', fl([steps[0], 'Llm dedup filter: 30 in, 23 kept', ...noise])], ['only one selection filter step', fl([steps[0], ...noise])]], {});
