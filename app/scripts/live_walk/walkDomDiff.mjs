export function shapeOf(node, depth = 0) {
  const KEPT = /^(role|type|aria-.+|data-.+)$/;
  if (!node || depth > 8) return [];
  const attrs = Array.from(node.attributes || []).filter((a) => KEPT.test(a.name) && a.name !== 'aria-current').map((a) => `${a.name}=${a.value}`).sort();
  const self = `${depth}:${String(node.tagName || '').toLowerCase()}[${attrs.join(',')}]`;
  return [self, ...Array.from(node.children || []).flatMap((child) => shapeOf(child, depth + 1))];
}

export function sameFlowVerdict(first, second) {
  const a = Array.isArray(first) ? first : [];
  const b = Array.isArray(second) ? second : [];
  if (!a.length || !b.length) return { colour: 'AMBER', why: 'no DOM was captured on one path, so the two flows were not compared', diff: [] };
  const diff = [];
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) if (a[i] !== b[i]) diff.push({ at: i, first: a[i] ?? null, second: b[i] ?? null });
  return diff.length ? { colour: 'RED', why: `the two paths differ in ${plural(diff.length, 'DOM node')}, first at ${diff[0].at}`, diff } : { colour: 'GREEN', why: 'the two paths render the same DOM structure', diff };
}
