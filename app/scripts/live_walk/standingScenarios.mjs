export const STANDING_SCENARIOS = [
  { id: 'S1-A-installs-and-runs', always: true, installer: 'A', builder: 'A', runner: 'A', test: 'app/backend/test/reqAud06AInstallsAndRuns.test.js' },
  { id: 'S2-A-installs-B-runs', always: true, installer: 'A', builder: 'A', runner: 'B', test: 'app/backend/test/req_aud06_three_person_cuj.test.js' },
  { id: 'S3-B-builds-C-runs', always: true, installer: 'A', builder: 'B', runner: 'C', test: 'app/backend/test/req_aud06_three_person_cuj.test.js' },
];
export const REQUIRED_SCENARIOS = ['S1-A-installs-and-runs', 'S2-A-installs-B-runs', 'S3-B-builds-C-runs'];

export function scenarioProblems(list = STANDING_SCENARIOS) {
  const out = [];
  const ids = list.map((s) => s.id);
  for (const id of REQUIRED_SCENARIOS) if (!ids.includes(id)) out.push(`missing scenario ${id}`);
  for (const s of list) {
    if (s.always !== true) out.push(`scenario ${s.id} is not always-run`);
    if (!s.installer || !s.builder || !s.runner) out.push(`scenario ${s.id} names no installer, builder or runner`);
  }
  const s2 = list.find((s) => s.id === 'S2-A-installs-B-runs');
  if (s2 && s2.installer === s2.runner) out.push('S2 must run as a different person than the installer');
  const s3 = list.find((s) => s.id === 'S3-B-builds-C-runs');
  if (s3 && (s3.builder === s3.runner || s3.builder === s3.installer)) out.push('S3 must have a builder who is not the installer and a runner who is not the builder');
  return out;
}
