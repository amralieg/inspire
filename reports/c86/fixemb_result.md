fixemb REQ-1454 (REQ-071 follow-on)
Regenerated (4 files, 2 notebooks x 2 copies): inspire_discover.ipynb, inspire_generate.ipynb (app/agent/agent and app/)
embed check --build: before = stale discover, generate; after = "generated notebooks current", pins match
cmp: agent copy == app copy for discover, generate, dbx_inspire_ai_agent (identical)
parse: json + ast per code cell OK (2 code cells each)
sizes: discover 2979, generate 2966, dbx_inspire_ai_agent 5899670 (< 6000000)
bundle-agent-notebook.mjs: no further diff; noCompanyNames test 11/11 pass
Walks/Apps/jobs created: none
DONE 64d09564c
