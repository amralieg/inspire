import { raisePermissions } from './permissionBus.js';

export async function scanPermissionsAtLoad(api, { raise = raisePermissions } = {}) {
  const got = await api('/api/run/check', { method: 'POST', body: JSON.stringify({ params: {} }), raise: false });
  const permissions = Array.isArray(got?.permissions) ? got.permissions : [];
  if (got?.check_pending || !permissions.length) return [];
  raise(permissions);
  return permissions;
}
