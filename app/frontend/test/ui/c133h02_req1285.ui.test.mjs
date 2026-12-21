// REQ-1285 (ALREADY-ON-DEV, c133h02): a non-admin's wizard run check answered 403 opens the Permission Required dialog with the grants and keeps Next blocked
// (it stayed a silently locked Next). Re-run under the row's own name: the real wizard driven to the Data step against a 403 /api/run/check with `permissions`.
import './req825RunCheck403.ui.test.mjs';
