// REQ-AUD-05: Request Access wherever access is missing: the Start picker marks an unreadable catalog "No access" and gives it its own in-app Request Access button (same row check as REQ-521, named by the AUD row id).
import { main } from './rowwalk.mjs';
import { spec as base } from './walk521.mjs';
export const spec = { ...base, id: 'REQ-AUD-05', title: 'Request Access button wherever access is missing (Start picker)' };
main(spec, import.meta.url);
