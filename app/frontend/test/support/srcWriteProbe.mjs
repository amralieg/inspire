import fs from 'node:fs';
import path from 'node:path';
import { syncBuiltinESMExports } from 'node:module';

const ROOT = process.env.SRC_WRITE_PROBE_ROOT;
const LOG = process.env.SRC_WRITE_PROBE_LOG;
const record = (op, target) => {
  if (typeof target !== 'string' && !(target instanceof URL)) return;
  const abs = path.resolve(target instanceof URL ? target.pathname : target);
  if (abs.startsWith(ROOT + path.sep)) fs.appendFileSync(LOG, `${op} ${path.relative(ROOT, abs)}\n`);
};
for (const [name, at] of [['writeFileSync', 0], ['appendFileSync', 0], ['copyFileSync', 1], ['cpSync', 1], ['renameSync', 1], ['mkdirSync', 0], ['mkdtempSync', 0], ['symlinkSync', 1]]) {
  const real = fs[name];
  fs[name] = function probed(...args) { if (args[at] !== LOG) record(name, args[at]); return real.apply(this, args); };
}
for (const [name, at] of [['writeFile', 0], ['copyFile', 1], ['cp', 1], ['rename', 1], ['mkdir', 0], ['mkdtemp', 0]]) {
  const real = fs.promises[name];
  fs.promises[name] = function probed(...args) { record(`promises.${name}`, args[at]); return real.apply(this, args); };
}
syncBuiltinESMExports();
