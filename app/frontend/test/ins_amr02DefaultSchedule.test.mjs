// INS-AMR-02: a built MVP job keeps a daily 06:00 UTC schedule by default; the person can pick another time or no schedule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSpecFromUseCase, FRESHNESS_OPTIONS } from '../src/lib/implementWizard.js';

test('INS-AMR-02: the default MVP schedule is daily 06:00 UTC, whatever the browser time zone is', () => {
  process.env.TZ = 'Asia/Dubai';
  const spec = defaultSpecFromUseCase({}, { warehouseId: 'wh', inspireDatabase: 'cat.sch', sessionId: 1 });
  assert.equal(spec.schedule.enabled, true);
  assert.equal(spec.schedule.cron, '0 0 6 * * ?');
  assert.equal(spec.schedule.timezone, 'UTC');
});

test('INS-AMR-02: the schedule control offers another time and no schedule', () => {
  const ids = FRESHNESS_OPTIONS.map((o) => o.id);
  assert.ok(ids.includes('off') && ids.includes('daily') && ids.includes('weekly'));
});
