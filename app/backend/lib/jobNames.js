// REQ-628b: every job this App creates is named "go/inspire - ...". Jobs made before the rename start with "Inspire AI"; the one matcher
// below reads both, so an old job is still found.
const JOB_PREFIX = 'go/inspire';
const LEGACY_JOB_PREFIX = 'Inspire AI';

function inspireJobName(...parts) {
  return [JOB_PREFIX, ...parts].filter(Boolean).join(' - ');
}

// The name as an older install wrote it (same text, old prefix).
function legacyJobName(name) {
  return String(name).startsWith(JOB_PREFIX) ? LEGACY_JOB_PREFIX + String(name).slice(JOB_PREFIX.length) : String(name);
}

function isInspireJobName(name) {
  const text = String(name ?? '');
  return [JOB_PREFIX, LEGACY_JOB_PREFIX].some((p) => text === p || text.startsWith(`${p} - `) || text.startsWith(`${p} Demo`));
}

module.exports = { JOB_PREFIX, LEGACY_JOB_PREFIX, inspireJobName, legacyJobName, isInspireJobName };
