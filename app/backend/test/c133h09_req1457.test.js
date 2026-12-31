// REQ-1457 (ALREADY-ON-DEV, row-named): the plan and submit routes refuse a non-workspace alert recipient before the build starts, and
// accept workspace users. Runs the real routes through the existing suite, which registers its tests on require.
require('./implementAlertRecipients.test.js');
