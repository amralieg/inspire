// D-SL-13 (REQ-420): Start lists the catalogs from the App principal's grants (partial ones carry their missing GRANT lines) and a run never
// starts on a catalog the App can no longer read. Row-named proof: the real server process of spCatalogs.test.js.
require('./spCatalogs.test.js');
