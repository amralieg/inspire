# c229 result (REQ-229)

Suite recipe: serverless_ci.py from scratch/c98_cifix1 (not on dev), --suite py --files globs, sha 087a94ab7 (dev), profile my-uae.
c229-A my-uae 519352098308398 SUBMITTED files v166*, v197* (8 files); counts pending
c229-B my-uae 592748985789176 SUBMITTED files v144*, v147*, v149* (12 files); counts pending
Note: brief says at most 3 files per run; the CI runner takes globs, so each run covers all files of the named versions. D-33: nothing created besides the runs.
WAITING 519352098308398 592748985789176 my-uae read each run's task error/summary (counts, FAILING lines); PASS with counts or FAIL with first file, then fix at root with fail-first test
