// One chunk of the Domains proposal. REQ-640: a failed chunk is asked again in halves, down to 1 table, which is asked once more; never silently skipped.
// RC7W-W7-06: a server that stopped at its time budget names the tables it did not place; those are asked again, or in halves when it placed none.
export async function askDomains(post, route, body) {
  const halves = async () => {
    if (body.tables.length < 2) return post(route, body);
    const mid = Math.ceil(body.tables.length / 2);
    const a = await askDomains(post, route, { ...body, tables: body.tables.slice(0, mid) });
    const b = await askDomains(post, route, { ...body, tables: body.tables.slice(mid) });
    return { domains: [...(a.domains || []), ...(b.domains || [])] };
  };
  let got;
  try { got = await post(route, body); } catch { return halves(); }
  if (!got.partial) return got;
  const left = new Set(got.remaining || []);
  if (left.size >= body.tables.length) return halves();
  const rest = await askDomains(post, route, { ...body, tables: body.tables.filter((t) => left.has(t.name)) });
  return { domains: [...(got.domains || []), ...(rest.domains || [])] };
}
