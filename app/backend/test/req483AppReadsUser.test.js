// REQ-483 (ALREADY-ON-DEV, row-named): the App-reads check grants the audience on the objects the App reads, and the workspace groups
// admins and users are never viewers who need a grant. Runs the real routes through appReadsUser.test.js, registered on require.
require('./appReadsUser.test.js');
