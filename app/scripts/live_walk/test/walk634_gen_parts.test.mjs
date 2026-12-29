import test from 'node:test'; import assert from 'node:assert/strict';
import { toScreen, SCREEN_BTN, ROW_SEL } from '../walk634_gen_parts.mjs';
// a page double for the mode switch: a Screen button with aria-pressed, rows only render once Screen is pressed
const fake = (pressed, has = true) => { const st = { pressed, clicks: 0 };
  const btn = { count: async () => (has ? 1 : 0), getAttribute: async () => String(st.pressed), click: async () => { st.clicks++; st.pressed = true; } };
  return { st, page: { locator: (sel) => { assert.equal(sel, SCREEN_BTN); return { first: () => btn }; } } }; };
const noWait = async () => {};
test('Genie mode (Screen not pressed): the walk switches to Screen', async () => { const { st, page } = fake(false); assert.equal(await toScreen(page, noWait), true); assert.equal(st.clicks, 1); assert.equal(st.pressed, true); });
test('already on Screen: no click', async () => { const { st, page } = fake(true); assert.equal(await toScreen(page, noWait), false); assert.equal(st.clicks, 0); });
test('no mode switch in the App: no click, no throw', async () => { const { page } = fake(false, false); assert.equal(await toScreen(page, noWait), false); });
test('the row selector targets table or record rows, not column headers or cards', () => { assert.match(ROW_SEL, /columnheader/); assert.doesNotMatch(ROW_SEL, /card/); });
