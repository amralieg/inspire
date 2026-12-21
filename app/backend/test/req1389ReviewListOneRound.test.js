// REQ-1389 (High): the Review list reads its rows and both scope reads in one warehouse round (c806ReviewLoadTime, REQ-1389 cases).
// Own file: that suite keeps module state, so it runs in its own process.
require('./c806ReviewLoadTime.test.js');
