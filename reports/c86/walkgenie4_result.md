R00 BLOCKED install of dev 09b02936278bb93f48dc5d9b49077e6a5b717113 as App inspire-c96-walkgenie4 on my-gcp: release files built (SKIP_BUILD package-for-workspace; build_assets via the internal PyPI proxy with files.pythonhosted.org rewritten to its /packages path; release.py build tag v1.6.2, 4 files), assets tar copied to the workspace by job run 36147860956393 SUCCESS, installer job run 151579574317754 submitted (not yet read). No job of the App SP existed (fresh App name).
R01 BLOCKED C94-GENIE-RELATED-LLMCALLS (a): needs the installed App, then Discover + Build MVP (each over 5 min, REQ-1088).
R02 BLOCKED C94-GENIE-RELATED-LLMCALLS (b): same cause as R01.
R03 BLOCKED C94-GENIE-TABLELIST-GATE: same cause as R01.
NOT WORKED ON: wizard-skip and asset-hash check, Discover, Build MVP, fixture grants, Ask-box walk, screenshots, console/4xx-5xx capture.
NEXT: read installer run 151579574317754 (expect SUCCESS in about 9 min), then /api/health build.sha, /api/defaults, asset hash; then journey.mjs --phase start on a fixture catalog, Build MVP, then the Ask rows.
CLEANUP D-33 (open, nothing deleted yet): App inspire-c96-walkgenie4; schemas amrali_semunity.c96_walkgenie4_tmp (volume rel with the 358 MB tar) and amrali_semunity.c96_walkgenie4_inst; the user-folder install folder inspire-install-c96-walkgenie4; inspire-ai/inspire-c96-walkgenie4 notebook folder. inspire-c94-walkgenie3 leftovers: App absent from apps list; schemas not rechecked.
WAITING 151579574317754 read the installer run result, then walk
