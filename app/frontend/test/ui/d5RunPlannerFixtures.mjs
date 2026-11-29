// d5 (REQ-587 W7) fixtures for the run planner and the Runs step. Industry-neutral names only. Written with the tests; no lane edits it.
const fqn = (schema, n, start = 1) => Array.from({ length: n }, (_, i) => `main.${schema}.t${String(start + i).padStart(2, '0')}`);

// Four shared hubs; two of them also sit inside the Orders domain list, to prove hubs are taken out of the core count.
export const HUBS = ['main.ref.party', 'main.ref.item', 'main.ref.calendar', 'main.ref.region'];

export const DOMAINS = [
  { name: 'Finance', tables: fqn('fin', 25), signal: 50, signalText: 'duplicate payments, write-offs' },
  { name: 'Facilities', tables: fqn('fac', 5), signal: 5, signalText: 'idle space' },
  { name: 'Orders', tables: [...fqn('ord', 24), 'main.ref.party', 'main.ref.item'], signal: 90, signalText: 'late deliveries, returns' },
  { name: 'Customers', signal: 70, signalText: 'repeat contacts, churn', subdomains: [
    { name: 'Customer Service', tables: fqn('svc', 26), signal: 70, signalText: 'repeat contacts' },
    { name: 'Loyalty Program', tables: fqn('loy', 22), signal: 15, signalText: 'lapsed members' },
    { name: 'Contact Preferences', tables: fqn('pref', 4), signal: 5, signalText: 'opt-out gaps' },
  ] },
  // 38 tables in two subdomains: below about 40, so one run (a coherent group is not cut).
  { name: 'Inventory', signal: 30, signalText: 'stock-outs', subdomains: [
    { name: 'Warehouse Stock', tables: fqn('wh', 19), signal: 18, signalText: 'stock-outs' },
    { name: 'Store Stock', tables: fqn('st', 19), signal: 12, signalText: 'shrink' },
  ] },
];

// Match: 5 use cases; one off-topic (no table or domain it can be placed on), one hub-only.
export const USE_CASES = [
  { ref: 'u1', text: 'Reduce late deliveries in the last mile', tables: ['main.ord.t03', 'main.ord.t04'] },
  { ref: 'u2', text: 'Spot duplicate supplier invoices', tables: ['main.fin.t02'] },
  { ref: 'u3', text: 'Predict which customers will stop buying', tables: ['main.svc.t05', 'main.loy.t02'] },
  { ref: 'u4', text: 'Plan the office party menu', tables: [] },
  { ref: 'u5', text: 'Cut returns on large items', tables: ['main.ord.t10'] },
];
