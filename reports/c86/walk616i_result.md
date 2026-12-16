# walk616i (REQ-616 variants: wizard, own, archive, noeffect), my-adp
Build: origin/dev 6b630852a packaged locally (release.py build v1.6.2, assets reused from the v1.6.2 build); installer run 303183978160314 SUCCESS; App inspire-c94-walk616i; fixture schema c94_walk616i_fx (not the install schema c94_walk616i).
R00 PASS install: App did not exist before install, so no App SP job was running; /api/defaults 200 with envSkipsSetupWizard true, #/home served (probe800 run 1043362008605135). Served index-PFn3LyBg.js, index-DW2VG1eW.css and ImplementWizard-DhFHSPka.css are all in the built zip (asset hash = build).
R01 PASS wizard 1440x900 run 859967555187483: clicked Start New Discovery, then Try it on sample tables; 3 PASS rows, 0 console errors, 0 4xx/5xx; shots wizard_desktop__*.
R02 PASS wizard 1280x800 run 82859698398849: same clicks, 3 PASS rows, 0 errors; shots wizard_laptop__*.
R03 FAIL own 1440x900 run 930908172592327: 25 PASS, 1 FAIL desktop_O03_pick_profile ("picked first non-default"), 0 console errors or 4xx/5xx. Cause: fresh App has no saved profile, so the picker lists only "No profile" and the walk (walk616_own.mjs, O03 step) has nothing to pick; fixture precondition, not an App defect. Repro: open #/start, Start New Discovery, open the profile picker: one option. Needs a saved profile to pass.
R04 FAIL own 1280x800 run 196972369658038: identical (laptop_O03_pick_profile), same cause.
R05 FAIL noeffect 1440x900 run 682394850318448: 5 EFFECT, 2 NOOP-CURRENT-PAGE, 1 NOOP-DEFECT (WIZ-NoProfile: click "No profile" in the wizard changes nothing; it is the already-selected card built at app/frontend/src/pages/LaunchPage.jsx:909, no state marker, so the script rates it a defect; unconfirmed whether it is a real defect), 20 NOT-FOUND (controls that exist only after a past run, session or value view exists; fresh App has no runs). 0 console errors or 4xx/5xx.
R06 FAIL noeffect 1280x800 run 97148543142457: same counts and rows as R05.
R07 BLOCKED archive 1440x900 run 915832068190500: NO-ARCHIVE-BUTTON; fresh App has no runs on #/runs, and starting a run was out of scope.
R08 BLOCKED archive 1280x800 run 896628702726569: same.
Not covered: Implement access check not reached (no wizard launch); no warehouse grant added or needed. Needs: a seeded run and a saved profile to finish own/noeffect/archive.
Screenshots: reports/c86/walk616i_shots (one per row id and viewport).
CLEANUP (D-33): schemas c94_walk616i_fx, c94_walk616i, c94_walk616i_tmp (volume rel) dropped (SUCCEEDED); install folder inspire-install-c94-walk616i and walks/w616i_* workspace folders deleted; no jobs besides the serverless submit runs; no grants added. App inspire-c94-walk616i delete issued, compute state "Deleting resources": LEFT until it shows gone.
DONE f968c5904
