# ft51 result (origin/dev 148f51493; no code change needed, verdicts ON-DEV)
Local runs: backend 3 files 13/13 pass; UI batch1 (t587Ui05Links, d4Domains, c47I43Untested) 27/27 pass; UI batch2 (req649SameSteps, launchDiscovery, c33WizA2Discover) 10/10 pass. No live walk (a later walk builder does that).
REQ-600 ON-DEV c82251823 (default Standard, AI Enhanced opt-in), 9bceb54d2 (same steps both paths): launchDiscovery 'REQ-600: Standard Discovery is the default...', req649SameSteps 'links/domains step draws the same DOM' both paths, c33WizA2Discover 'More settings' under Review; pass
REQ-601 ON-DEV 79968c4e8: c47I43Untested 'REQ-601: the Classify page lists the tables left Out, each can be brought back In, Select all and Deselect all'; pass (REQ-637 later reshapes it to two lists; separate row, not in this task)
REQ-602 ON-DEV adc102c0f: d4Domains T-602-01/02/03 and t587Ui05Links T-602-01 (progress bar done of total; no 'takes a minute'; failing chunk never ends in 'did not return domains'); pass. Closing grep: 'takes a minute|data-busy-hint' in app/frontend/src has no hits on origin/dev
REQ-603 ON-DEV bc8d5b447: t587Ui05Links 'REQ-603: /api/relationships is asked once Classify has finished, before Next' pass; StartWizard.jsx keeps Links mounted from then on
REQ-604 ON-DEV ea39c6dba: d4Domains T-604-01 (9,000 tables chunked, retry, skip note, dedupe line), T-604-01b; backend scopeDomains.test.js; pass
Not verified here: live behaviour on an installed build (rows were reopened after walks graded label-only); the walk builder must run a live walk for each row.
DONE cc2193554
