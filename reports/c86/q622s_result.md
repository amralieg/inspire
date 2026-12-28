REQ-622 PASS-BY-TEST (already on dev) 357905845: Excel export has styled header, frozen header and ID column, autofilter on every header cell (commits 31ae30ad7, 9b9c6220b, 689dd6e2a; test 'REQ-622' in app/frontend/test/req610Overview.test.mjs passes locally on origin/dev 357905845)
REQ-622 NOT-WALKABLE the export is a file download checked at file level (xlsx XML) by that test; no scratch App, job or schema was created, so nothing to delete (D-33)
REQ-622 NOTE the "more columns" part is superseded by REQ-656 (15-20 columns); the ledger row still says OPEN, so the coordinator can mark it DONE
DONE 1803db449
