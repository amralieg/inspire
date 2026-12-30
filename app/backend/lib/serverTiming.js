const TIMED = new Set(['GET /api/inspire/sessions', 'GET /api/inspire/run-figures', 'POST /api/inspire/value/case-plan']);

function serverTiming(req, res, next) {
  if (!TIMED.has(`${req.method} ${String(req.originalUrl || req.url).split('?')[0]}`)) return next();
  const start = process.hrtime.bigint();
  const writeHead = res.writeHead;
  res.writeHead = function timed(...args) {
    if (!res.headersSent) res.setHeader('Server-Timing', `app;dur=${Number((process.hrtime.bigint() - start) / 1000n) / 1000}`);
    return writeHead.apply(this, args);
  };
  next();
}

module.exports = { serverTiming, TIMED };
