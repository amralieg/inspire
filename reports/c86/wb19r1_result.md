wb19r1 (continues wb19). dev d3e8b1a94487, dry-run release v1.6.2-rc.9, scratch App inspire-c98-wb19 on my-aws (RUNNING).
wb19 history: installer run 1107535818479285 SUCCESS (my-aws); targeted py run 398711374222131 SUCCESS (my-aws, 9 files, 210 passed in 264.89s, files: v163 x4, v190, v195, v198, v169, v220).
REQ-298 PASS d3e8b1a94 py-run 398711374222131 none(build-time byte count, no UI row) agent notebook 5,850,802 B in the built tree (149,198 B under the 6,000,000 cap, app/ and app/agent copies cmp-identical); v198_notebook_assets_out_test (incl. 100 KB margin guard) passed in the 210. The installed copy was not measured: the installed asset tar is 358 MB, over the 50 MB workspace-export limit.
REQ-271 BLOCKED d3e8b1a94 py-run 398711374222131 none the 8 named tests (v163 x4, v190, v195) pass; the row's acceptance is "full Python suite 0 failures on the final head": full suite submitted as 6 shards on my-aws (see WAITING line)
REQ-277 BLOCKED d3e8b1a94 py-run 398711374222131 none the named tests (v169, v198, v220) pass and notebook is under the cap; acceptance is "full Python suite 0 failures": same 6 shards
REQ-263 BLOCKED d3e8b1a94 none none live walk needs a discovery session with built use cases (walk263.mjs --session); the fresh App has none; discovery plus build takes hours
REQ-290 BLOCKED d3e8b1a94 none none needs a built entity-matching MVP to rebuild as is (mvpwalk290.mjs --session); same prerequisite
REQ-293 BLOCKED d3e8b1a94 none none needs a money-measure peer-comparison vibe rebuild on a built MVP; same prerequisite
