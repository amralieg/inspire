REQ-622 PASS-BY-TEST (already on dev) 327664c63: Excel export has styled header, frozen header and ID column, autofilter over the header (commits 31ae30ad7, 9b9c6220b, 689dd6e2a); test 'REQ-622' in app/frontend/test/req610Overview.test.mjs passes on origin/dev 327664c63 (npm ci, node --test: pass 1, fail 0)
REQ-622 NOT-WALKABLE the export is a file download checked at file level (xlsx XML) by that test; no App, job or schema created, nothing to delete (D-33)
REQ-622 NOTE the "more columns" part is superseded by REQ-656 (15-20 columns); ledger row can be marked DONE
Lines added/removed: src 0/0, tests 0/0
DONE f9f0dc628
