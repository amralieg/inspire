// REQ-806: JSON API answers over GZIP_MIN_BYTES go out gzip-compressed when the caller accepts it (a 600 use case run is ~27 MB of JSON, ~99% redundant).
const zlib = require('zlib');
const GZIP_MIN_BYTES = 64 * 1024;

function gzipJson(req, res, next) {
  if (!req.path.startsWith('/api/') || !/\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''))) return next();
  const plain = res.json.bind(res);
  res.json = (body) => {
    const text = JSON.stringify(body);
    if (text === undefined || text.length < GZIP_MIN_BYTES || res.headersSent) return plain(body);
    zlib.gzip(text, { level: 4 }, (err, zipped) => {
      if (err) return plain(body);
      res.vary('Accept-Encoding');
      res.set('Content-Encoding', 'gzip');
      res.type('application/json').send(zipped);
    });
    return res;
  };
  return next();
}

module.exports = { gzipJson, GZIP_MIN_BYTES };
