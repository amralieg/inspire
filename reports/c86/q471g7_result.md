# q471g7 REQ-471
Earlier branches: q471sr2 (my-adp, PASS both viewports, merged to dev 223747112), q471f5r2 (my-gcp PASS), q471nr1 (my-aws PASS, 935000929258234). origin/dev b27a6ed39 contains the catalog-list fix (cc12ddd8a, 119f6175d, 434dc2b8e). No new code needed; row is a screen row, so tests only (REQ-AUD-16).
Serverless backend test run submitted: run 430239068594137 on my-aws, sha b27a6ed39, files c66CatalogListAhead, spCatalogs, installerDataCatalogs. No App or job created, nothing to clean up (D-33).
WAITING 430239068594137 my-aws read the run result (serverless_ci.py output tail); if TERMINATED:SUCCESS with 0 failing tests write "REQ-471 PASS b27a6ed39 run 430239068594137" and DONE <sha>, else record FAIL with the error line
