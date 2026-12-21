// D-SL-8A / D-SL-9A (REQ-417): the Permission Required dialog names READ METADATA, and lists only the grants the App lacks.
// 8A (the installer grants READ METADATA on each picked catalog) is proved by installer/test/test_read_catalogs.py (installer suite).
require('./c132_req417.test.js');
require('./c47SourceGrantRows.test.js');
