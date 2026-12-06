# W38 brief: rename the two kept names too (REQ-628b), on top of the rename lane
Base: origin/scratch/w29-rename (1bdd66df5). Branch: scratch/w38-rename. Owner: "Rename both".
1. The 'Let Inspire Decides' option and its notebook widget value -> 'Let go/inspire decide' (agent widget in app/agent/agent/inspire_lib.py 04_table_election + LaunchPage.jsx TABLE_ELECTION). Old saved value 'Let Inspire Decides' must still be read as the same choice (one alias map).
2. Job-name prefix 'Inspire AI - ...' (server.js, genieNotebookJob.js, inspireImplement.js, demoDataPipeline.js) -> 'go/inspire - ...'. Old jobs must still be found: LEGACY_JOB_NAME / prefix matchers accept both (one matcher). Fail-first NEW tests (backend + py) for both aliases. Do not regenerate notebooks. Report.
