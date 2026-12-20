// REQ-330 on the built MVP App: runs the shared mvpapp_reqs walk for this row only (both viewports, shot named by REQ id, console and 4xx/5xx captured).
// Usage: --rows is fixed here; pass --n-week N --from D --to D as mvpapp_reqs documents.
process.argv.push('--rows', '330');
await import('./mvpapp_reqs.mjs');
