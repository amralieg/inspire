# fixmerge7 result
Step 1: frontend dist, embed (write then check), bundle and notebook cmp were already current on the branch (no diff before the fix); node_modules were copied from sibling clones with identical lockfiles because the public npm registry is blocked by the egress firewall.
Step 2 REQ-1234 req1234WizardReload: red reproduced (intermittent, 1 of 3 with the CI prebundle setup; locally without setup 3 of 3 green). Root cause: app/frontend/src/components/startWizard/StartWizard.jsx draft-save effect returned early while draftKey was '' (until /api/me answers), and the typed name reaches storage through several effect hops, so a reload right after typing lost it. Fix: save under the no-user key until the user is known (folded into the user key on restore), plus a pagehide flush of the latest draft.
Test: existing req1234WizardReload.ui.test.mjs untouched; added one case (reload before /api/me answers), fails before the fix, passes after. After the fix: 3 runs of the file, 3 pass 0 fail (3 tests). Before pushing: noCompanyNames 9 pass, cmp OK, bundle no diff, embed check OK, npm run build OK.
Not done: full CI run (coordinator); one intermediate run of the new case failed once before the pagehide flush was added.
Lines (src, tests): src +13 -0 (StartWizard.jsx), tests +14 -2; regenerated dist excluded.
DONE b2c9e0818
