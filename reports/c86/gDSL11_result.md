# gDSL11: D-SL-11

D-SL-11 SUPERSEDED by REQ-599 (origin/dev cbd61fded): not built, not walked.

- D-SL-11 (Amr, 11-19): a built App reads as the App service principal by default; per-user is offered only when a source has row filters or column masks.
- The REQ-418 lane implemented that in 759a0c82d (APP_ACCESS_DEFAULT = 'sp'), merged into dev.
- REQ-599 (Amr, 11-30, "both inspire and MVP opens with user identity ... I approve all tests") is newer. 2e9804aca, merged to dev as eae647168, set APP_ACCESS_DEFAULT = 'user' (app/frontend/src/lib/implementWizard.js:224). Its live check is "new build with defaults -> App auth user".
- The two asks contradict each other for the default identity of a built MVP App. Newest explicit ask wins, so dev follows REQ-599. Changing the default back to 'sp' would revert an approved newer decision and break its pins.
- D-1 (recorded, revert if Amr picks otherwise): D-SL-11 closed as superseded by REQ-599 for the default identity. Still open for Amr: whether REQ-599 should be narrowed to "per-user default only on a policied source". Not changed by this builder.
- Live proof: none. The install on my-gcp was stopped before the App existed, because the row needs no walk once superseded.
- D-33 cleanup: deleted workspace folder c98gDSL11 (my own upload). No App, job, alert, dashboard or Genie space was created.

DONE cbd61fded
