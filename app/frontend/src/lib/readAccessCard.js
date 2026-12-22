export const missingReadGrants = (required, granted) => required.filter((g) => !granted.includes(g));
export const needsReadAccessCard = (required, granted) => missingReadGrants(required, granted).length > 0;
