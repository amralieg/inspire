// REQ-599 diagnostic: print who the walk token is (SCIM Me), so a walk can pick a session this identity launched. Prints no secret.
const r = await fetch(`${process.env.WALK_HOST}/api/2.0/preview/scim/v2/Me`, { headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}` } });
const j = await r.json().catch(() => ({}));
console.log('WHOAMI', r.status, j.userName, j.displayName);
