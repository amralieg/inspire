# fix806u result (REQ-806 Review load, summary projection)

Six loads before (fix806r, ce1f2df38), cold|warm at 1440x900 then 1280x800: 4178/2556/2677 | 3200/2612/2590 ms.
Six loads after: NOT MEASURED. The live install and walk did not run within the time budget.

R-806u-test PASS fail-first test: 3 new tests in c806ReviewLoadTime.test.js (summary /results, summary /usecases, /usecase-detail); 3 fail before the server change, 8 of 8 pass after; commit 29075dd69
R-806u-projection PASS GET /api/inspire/results and /usecases accept view=summary; SQL cut to 120 chars, genie_instruction to 121, Technical Design dropped; summary payload under 25% of full in test; commit 29075dd69
R-806u-lazy-detail PASS (unit test only) GET /api/inspire/usecase-detail and ResultsPage fetch on row open; not clicked live; commit 29075dd69
R-806u-live-loads BLOCKED six loads not run: release built (v1.6.2-rc.1, local), assets tar copied by serverless run 135016445508530 (SUCCESS), installer never submitted

Code SHA: 29075dd69 (on origin/fix/c96_fix806r). Lines, base ce1f2df38: src +127 -5 (5 files incl. rebuilt dist), tests +46 -1.

D-33 cleanup: scratch schemas c96_fix806u_inst and c96_fix806u_tmp (with volume rel) and workspace folder inspire-install-c96-fix806u on my-aws were created and then removed. No App or job left.

Left: install the scratch App from this build, seed 600 rows, run the six loads cold and warm. If /results is still over 3000 ms cold, try SQL-side projection of results_json.

WAITING none rerun-live-walk-from-29075dd69
