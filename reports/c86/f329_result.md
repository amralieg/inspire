# f329 result (REQ-329)
Root cause: implement_grouping_problems only required that inspire_group_records receives a variable named group_by and that the variable is bound somewhere. A generated notebook could rebind it (to all, to a fallback, or to a list of candidate columns), so the run grouped by a column other than the one asked, while the status line named the asked one. Fix: every binding of group_by must be a plain widget read (dbutils.widgets.get or inspire_widget, inside str or strip); any other binding is refused and goes back to Genie with the reason (app/agent/agent/inspire_lib.py, _implement_group_by_substitutes). Closing grep: the only caller of the check is implement_grouping_problems (one site).
Test: app/agent/tests/unit/v329_grouping_wins_test.py, 5 of 8 cases fail before and all pass after; v169 and r43 grouping tests pass (62 passed); noCompanyNames 11/11; notebook copies cmp identical; bundle leaves no further diff. Not live-walked (coordinator runs serverless proof).
Lines: +38 -1 src, +27 tests.
REQ-329 ON-DEV-READY c667b06f3 v329_grouping_wins_test.py
DONE f68cc1e0c
