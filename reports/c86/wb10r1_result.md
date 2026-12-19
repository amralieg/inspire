# wb10: live-walk proof for REQ-1202 REQ-1205 REQ-1208 REQ-1209 REQ-1213 REQ-1222
Build: dry-run v1.6.2-rc.9 of origin/dev d3e8b1a94, scratch App inspire-c98-wb10 on my-uae, installer run 145392854459501 SUCCESS. Smoke walk run 356322450711881 SUCCESS.
Discover launched by journey walk run 24931331287586: session 1797669690502908700 (desktop only; W01-W09 and M01 PASS, 0 console errors, 0 bad responses).
Sub-walks PASS on this build (run, both viewports 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx): REQ-1234 wizard Next on classify step run 287909055595347 (shots REQ-1234_desktop.png, REQ-1234_laptop.png); C67-START-SYNC-ROUTES run 957000042756949 (shots C67-START-SYNC-ROUTES_desktop.png, _laptop.png).
Rows (no row is PASS yet: each still has a walk that needs the finished Discover session or a generated App):
REQ-1202 BLOCKED d3e8b1a94 - walk527 needs --genapp (Build MVP output on a finished Discover session 1797669690502908700); pending
REQ-1205 BLOCKED d3e8b1a94 - REQ-189 half needs Build MVP -> Genie -> vibe on the finished session; REQ-102 half superseded by REQ-473 (builder q1205); pending
REQ-1208 BLOCKED d3e8b1a94 - walk616 (#/run on a remembered run) submitted, see next line; pending
REQ-1209 BLOCKED d3e8b1a94 - C67 half PASS (run 957000042756949, both viewports); C66/C72 need a Build MVP walk script and a built MVP; pending
REQ-1213 BLOCKED d3e8b1a94 - REQ-004 and REQ-022 need the finished Discover session and an MVP build; pending
REQ-1222 BLOCKED d3e8b1a94 - wizard journey half PASS (REQ-1234 run 287909055595347, both viewports); REQ-585 items 2-10 and REQ-620 need the finished session; pending
D-33 cleanup still owed at the end: App inspire-c98-wb10, installer folder /Users/<me>/c98wb10, walk folder c98wb10_walks, scratch grants.
wb10r1: Discover run 24931331287586 SUCCESS; submitted on my-uae against scratch App inspire-c98-wb10: walk620 --session 1797669690502908700 run 513671859840345 (results /Workspace/Users/amr.ali@databricks.com/c98wb10_walks/wb10r1_620_20261219T085031Z), walk616 --session 1797669690502908700 run 890254242966630 (results .../wb10r1_616_20261219T085138Z). Not yet done: Build MVP, walk527 --genapp, D-33 cleanup.
WAITING 513671859840345,890254242966630 my-uae when both terminate: export results, record rows for REQ-1222 (walk620) and REQ-1208 (walk616), then Build MVP, walk527 --genapp, D-33 cleanup
