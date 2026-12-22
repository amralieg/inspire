// The yearly of a shape-2 answer, from its plan and the typed numbers (preview, PUT answers, and the re-price on read of Discover rows).
const VCP = require('./valueCasePlan');
const { projectionOf } = require('./valueProjection');
const { badRequest } = require('./inspireImplement');

const shape2Yearly = (plan, answers) => {
  const over = (a) => (a && typeof a === 'object' ? { ...a, excluded_groups: [] } : {});
  answers = over(answers);
  const got = VCP.yearlyOf(plan && typeof plan === 'object' ? plan : {}, answers);
  if (got.errors) throw Object.assign(badRequest(Object.values(got.errors)[0]), { errorMap: got.errors });
  // REQ-507 L2: likely is the server total; low/high re-run the same maths with every ticked factor at its own min/max (pct is clamped to the bounds).
  const given = answers && typeof answers === 'object' ? answers : {};
  const ticked = Object.entries(given.economic_factors && typeof given.economic_factors === 'object' ? given.economic_factors : {}).filter(([, a]) => a && a.on === true);
  const at = (pct) => {
    if (!ticked.length) return got.yearly.total.amount;
    const r = VCP.yearlyOf(plan, { ...given, economic_factors: { ...given.economic_factors, ...Object.fromEntries(ticked.map(([id, a]) => [id, { ...a, pct }])) } });
    return r.yearly ? r.yearly.total.amount : got.yearly.total.amount;
  };
  let projection;
  try {
    projection = projectionOf({ gross: { low: at(-1e6), likely: got.yearly.total.amount, high: at(1e6) }, ...(given.economics && typeof given.economics === 'object' ? given.economics : {}) });
  } catch (err) {
    throw badRequest(`Ramp and cost: ${err.message}`);
  }
  return { ...got.yearly, projection };
};

module.exports = { shape2Yearly };
