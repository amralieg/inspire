const zlib = require('node:zlib');

// REQ-806 (C75 fix806o): the Review of 600 use cases read 327 KB of results and 9.8 MB of use case rows as plain JSON. An API answer of
// GZIP_FROM_BYTES or more goes out gzip'd to a browser that accepts it (level 1: fast, and JSON shrinks to about a fifth).
const GZIP_FROM_BYTES = 8192;

function gzipJson(req, res, next) {
  if (!/\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''))) return next();
  const plain = res.json.bind(res);
  res.json = (body) => {
    const text = JSON.stringify(body);
    if (text === undefined || Buffer.byteLength(text) < GZIP_FROM_BYTES || res.headersSent) return plain(body);
    zlib.gzip(text, { level: 1 }, (err, zipped) => {
      if (err || res.headersSent) return err ? plain(body) : undefined;
      res.set({ 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding', 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(zipped.length) });
      res.end(zipped);
    });
    return res;
  };
  return next();
}

module.exports = { gzipJson, GZIP_FROM_BYTES };
