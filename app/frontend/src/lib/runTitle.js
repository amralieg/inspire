export const runTitle = (runInfo) => String(runInfo?.run_name || '').trim();
export const monitorHeading = (runInfo) => runTitle(runInfo) || 'Monitor';
