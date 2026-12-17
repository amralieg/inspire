# walk634w result (REQ-634)
Build: origin/dev 09b029362 (version v1.6.2), packaged as a local release (release.py build with the walk634u assets tar, notebook pins unchanged), installed on my-gcp through the workspace installer run 295429945067827 SUCCESS as App inspire-c96-walk634w (https://inspire-c96-walk634w-8259555029405006.gcp.databricksapps.com). No job of the new App SP existed before install (new App).
WIZARD PASS /api/defaults (probe run 1060074350626140): envSkipsSetupWizard=true, warehouse and inspire database preset, agentVersion v1.6.2.
ASSET HASH PASS served assets/index-TPI-6sWg.js and index-DW2VG1eW.css = dev 09b029362 build output.
Fixture: 3 neutral tables in amrali_cat_02.c96_walk634w_fx; walk SP granted USE SCHEMA, SELECT on that schema.
Created (D-33, my-gcp): App inspire-c96-walk634w; schema amrali_cat.c96_walk634w_stage (volume rel); schema amrali_cat_02.c96_walk634w_fx; folders inspire-install-c96walk634w, c96w_walks; later Discover/MVP jobs, dashboard, alert, Genie space.
