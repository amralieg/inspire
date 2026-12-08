// sync Q-C22-5: the one host every test server binds and every test client connects to (serverless CI sets INSPIRE_TEST_HOST; the Mac keeps loopback).
const HOST = process.env.INSPIRE_TEST_HOST || '127.0.0.1';
process.env.INSPIRE_PAGE_HOST = process.env.INSPIRE_PAGE_HOST || HOST; // the page processes go/inspire starts listen where the test servers do (lib/hostedRun.js pageHost)
module.exports = { HOST };
