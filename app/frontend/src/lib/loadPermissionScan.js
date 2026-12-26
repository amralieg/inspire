import { raisePermissions } from './permissionBus.js';
import { askRunCheck } from './runCheckAsk.js';

export async function scanPermissionsAtLoad(api, { raise = raisePermissions, ...ask } = {}) {
  const got = await askRunCheck(api, JSON.stringify({ params: {} }), ask);
  const permissions = Array.isArray(got?.permissions) ? got.permissions : [];
  if (got?.check_pending || !permissions.length) return [];
  raise(permissions);
  return permissions;
}
