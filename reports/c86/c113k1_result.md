# c113k1: REQ-067 REQ-330 (Critical)
Base origin/dev 3f70df37a.
Ancestor checks (git merge-base --is-ancestor <sha> origin/dev):
- REQ-067: f151ab47f 53f468dad 603057533 d37f2fab8 0cbee9dd8 all ANCESTOR. Earlier fail-first (f067/cr067): v296_genie_money_parity_test.py red 2 failed with shell_sql.py at f151ab47f~1, 110 pass on dev.
- REQ-330: e885ca4e7, 8406de71b ANCESTOR (9d1f06bd2, cr330 tab-dump fix, NOT an ancestor; tab-dump gate must be re-proven live). Earlier fail-first: f12_genie_answer_test.py red on dev before drop_tab_blocks.
Live walks: not yet done (needs install of origin/dev build).
