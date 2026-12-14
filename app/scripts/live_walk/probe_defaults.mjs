// Read-only: the App's /api/defaults fields that prove the setup wizard is skipped. Args: --out dir
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, APP } from './walklib.mjs';
const a = args(); mkdirSync(a.out, { recursive: true });
const r = await fetch(APP + '/api/defaults', { headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}` } });
const d = await r.json().catch(() => ({}));
const pick = { status: r.status, agentVersion: d.agentVersion, envSkipsSetupWizard: d.envSkipsSetupWizard, isDatabricksApp: d.isDatabricksApp, hasServerPlatformAuth: d.hasServerPlatformAuth, warehouseSet: !!d.warehouseId, inspireDatabase: d.inspireDatabase, frontendBuild: d.frontendBuild, build: d.build };
writeFileSync(`${a.out}/defaults.json`, JSON.stringify(pick, null, 1)); console.log(JSON.stringify(pick));
