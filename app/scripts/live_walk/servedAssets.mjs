// REQ-563/564/566: a docs walk row is only evidence for the installed build when the served asset names contain the build hash.
export const servedAssetsFailure = (assets, build) => {
  if (!build) return 'no --build given: served asset hash not compared';
  if (!assets.length) return 'no served assets found';
  return assets.some((x) => x.includes(String(build))) ? '' : `served assets ${assets.join(',')} do not contain build ${build}`;
};
