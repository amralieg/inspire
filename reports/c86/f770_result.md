REQ-770 ON-DEV: app/frontend/test/ui/valueEdit.ui.test.mjs 4 pass 0 fail (new case red on origin/dev: value Edit 51x24 rgb(26,26,31) text "Edit" vs name Edit 24x24 rgb(105,105,115) icon only; green after), noCompanyNames 11 pass, embed cmp ok, bundle script no diff, npm run build ok
Fix: ValueBox.jsx data-value-edit drops the inline colour/font style, the "Edit" word and the icon overrides; it uses EDIT_BTN exactly like UseCaseRenameButton. Closing grep: EDIT_BTN is defined once (UseCaseNameEditor.jsx:43) and used at 2 sites (rename button, value Edit), both with no per-site override.
REQ-770 live walk NOT-WALKED (coordinator's serverless walk); no Apps, jobs, alerts, dashboards or Genie spaces created.
DONE 43780e984
