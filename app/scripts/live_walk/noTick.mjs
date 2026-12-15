// REQ-593a R03 (W03): a grid row with no checkbox is a row the App refused to tick (data-grid-state person or app), not a slow page. Name it at once instead of timing out 20 s on a missing element.
export function noTickMessage(name, state) {
  const why = { person: 'the signed-in person cannot read it', app: 'the App (go/inspire) cannot read it yet' }[state] || 'the row is not in the grid';
  return `no checkbox for ${name}: ${why} (data-grid-state=${state || 'none'}); grant the missing read in the fixture`;
}
