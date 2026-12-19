# yreqaud07: REQ-AUD-07
REQ-AUD-07 DUPLICATE of REQ-504 (DONE, same Amr quote "put these tabs at the top middle of the page", walked PASS on v1.6.2-rc.7 at 1440x900 and 1280x800, asset index-BWby2VSo.js, c104w38r1 a7b03a029); also covered by REQ-490 and REQ-568. Branch scratch/c98_yreqaud07 at origin/dev 1b5feaf54, no code change. Evidence on dev: ResultsNav.jsx renders the tabs as the first row of the results grid with justify-center; test app/frontend/test/ui/fx112TabsCentredRedRunBoxes.ui.test.mjs.
Earlier brief c104w105r2 recorded FAIL only because its walk (walkaud07.mjs) used its own 260 px "top" threshold in the demo, where the Runs list sits above the Results content (tabs at y=532/552); the tabs are centred (720 of 1440, 640 of 1280) and first in the Results content. Amr's wording defines no pixel bar. wkA2r4 and wkA2r3 pushed no result file.
Lines added/removed: src 0/0, tests 0/0. Created for D-33: nothing (no App, job, alert, dashboard or Genie space).
DONE 1b5feaf54
