# q418 result (REQ-418)
Step 1: origin/dev 010eae5f7 already carries REQ-418: identity step shown only when a source has a row filter or column mask (appAccessShown, app/frontend/src/lib/implementWizard.js), per-user choice under Advanced after v1 (Add/Remove/Vibe), Inspire and built-App reads as the App SP (f47ddc07a, 61dc274ce, 48956b49d, f6181111d, 759a0c82d). Pins: app/frontend/test/identityStep.test.mjs. No code change needed on this branch.
Note: the hidden-step default is 'user' (REQ-599, Amr 11-30, newer than REQ-418, pinned by decided tests implementWizardApp.test.js); left as is.
Live proof: dry-run release v1.6.2-rc.8-dry built from dev 010eae5f7, installer run 46442408314327 on my-aws, scratch App inspire-c98-q418, catalog amr_ali_cat.
REQ-418 PENDING-WALK 010eae5f7 installer run 46442408314327 submitted 12:45Z; walks at 1440x900 and 1280x800 not yet done
WAITING 46442408314327 my-aws when the run is SUCCESS, walk inspire-c98-q418 (identity step hidden without row filter/mask, shown with one; Advanced per-user after v1) at 1440x900 and 1280x800, then delete the App and scratch schema (D-33)
