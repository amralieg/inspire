// D-SL-10B (REQ-418): the App's service principal creates and starts every build job; no run-as flag, no installed job id.
// Row-named proof: it runs the same real code as spIdentity.test.js (which also pins the SEC-02 reversal of the data-read half).
require('./spIdentity.test.js');
