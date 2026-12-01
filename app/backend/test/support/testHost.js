// sync Q-C22-5: the one host every test server binds and every test client connects to (serverless CI sets INSPIRE_TEST_HOST; the Mac keeps loopback).
module.exports = { HOST: process.env.INSPIRE_TEST_HOST || '127.0.0.1' };
