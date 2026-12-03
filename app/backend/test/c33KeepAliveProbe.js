// Preloaded by c33KeepAlive.test.js: prints the keep-alive timeouts of the server once it listens, then exits.
const http = require('node:http');
const listen = http.Server.prototype.listen;
http.Server.prototype.listen = function (...a) {
  const r = listen.apply(this, a);
  this.once('listening', () => { console.log(`KA ${this.keepAliveTimeout} ${this.headersTimeout}`); process.exit(0); });
  return r;
};
