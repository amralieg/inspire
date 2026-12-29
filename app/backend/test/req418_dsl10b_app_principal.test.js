// REQ-418 / D-SL-10B: Inspire runs as the App service principal: Check again reads as the App, the source-access native listing reads with
// the App token, and the Permission Required offer is computed from the App's own grants.
require('./appReads.test.js');
require('./req418NativeListing.test.js');
